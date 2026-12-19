import { NativeModules, Platform } from 'react-native';
import { generatePDF } from 'react-native-html-to-pdf';
import FS from 'react-native-fs';
import Share from 'react-native-share';
import { Photo, uri } from '../../store';
import { scaled } from '../photo/PhotoComposer';
import { coords } from '../format';
import { storage } from '../../../config/storage.config';
export function details(p: Photo) {
  return [
    p.kind === 'video' ? 'Video' : 'Photo',
    new Date(p.time).toLocaleString(),
    p.fix?.address,
    p.fix
      ? coords(p.fix) + ' ±' + Math.ceil(p.fix.accuracy) + ' m'
      : 'Location unavailable',
    p.fix && 'GPS fix · ' + new Date(p.fix.time).toLocaleString(),
    p.heading,
    p.fix?.weather,
    p.fix?.observed &&
      'Weather fetched · ' + new Date(p.fix.observed).toLocaleString(),
  ]
    .filter(Boolean)
    .join('\n');
}
function escape(v: string) {
  return v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
async function embed(name: string, n: number) {
  const r = await scaled(uri(name), n);
  try {
    return 'data:image/jpeg;base64,' + (await FS.readFile(r.path, 'base64'));
  } finally {
    await FS.unlink(r.path).catch(() => {});
  }
}
export async function report(list: Photo[], title: string) {
  let html =
    '<html><style>@page{margin:10mm}body{font:14px sans-serif;color:#102935}section+section{page-break-before:always}p{white-space:pre-line;line-height:1.5}h2{color:#006958}</style><body>';
  for (const [i, p] of list.entries()) {
    const logo = p.logo ? await embed(p.logo, 120).catch(() => '') : '';
    html +=
      '<section>' +
      (logo ? '<img style="float:right;height:36px" src="' + logo + '">' : '') +
      '<h2>' +
      escape(title) +
      '</h2><b>' +
      (i + 1) +
      ' / ' +
      list.length +
      '</b><p>' +
      escape(details(p)) +
      '</p><img style="max-width:100%;max-height:570px" src="' +
      (await embed(p.final, storage.report)) +
      '"></section>';
  }
  const r = await generatePDF({
    html: html + '</body></html>',
    fileName: 'FieldReport' + Date.now(),
    width: 595,
    height: 842,
  });
  const url = r.filePath.startsWith('file:')
    ? r.filePath
    : 'file://' + r.filePath;
  await shareFiles([url], 'application/pdf');
}
async function shareFiles(urls: string[], type: string) {
  if (!urls.length) throw new Error('Select at least one file');
  if (Platform.OS === 'android') {
    await NativeModules.MediaExport.share(
      urls.map(url => url.replace(/^file:\/\//, '')),
      type,
    );
    return;
  }
  const files = urls.length === 1 ? { url: urls[0] } : { urls };
  await Share.open({ ...files, type, failOnCancel: false });
}
export const share = (list: Photo[], original = false) =>
  shareFiles(
    list.map(p => uri(original && p.original ? p.original : p.final)),
    list.every(p => p.kind === 'video')
      ? 'video/mp4'
      : list.some(p => p.kind === 'video')
      ? '*/*'
      : 'image/jpeg',
  );
