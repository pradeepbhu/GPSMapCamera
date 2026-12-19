import { NativeModules } from 'react-native';
import { lines } from '../format';
import FS from 'react-native-fs';
import type { Camera, VideoFile } from 'react-native-vision-camera';
import { add, Photo, root, Settings } from '../../store';
import { scaled, render } from '../photo/PhotoComposer';
import { storage } from '../../../config/storage.config';

export async function poster(camera: Camera) {
  const shot = await camera.takeSnapshot({ quality: 70 });
  try {
    return (await scaled(shot.path, storage.thumb)).path;
  } finally {
    await FS.unlink(shot.path).catch(() => {});
  }
}
export async function saveClip(
  file: VideoFile,
  preview: Promise<string>,
  s: Settings,
  info: Pick<Photo, 'time' | 'fix' | 'heading' | 'hasAudio'>,
) {
  const id = String(info.time),
    final = id + '-original.mp4';
  try {
    await FS.moveFile(file.path.replace(/^file:\/\//, ''), root + final);
  } catch (error) {
    const temp = await preview;
    if (temp) await FS.unlink(temp).catch(() => {});
    throw error;
  }
  const temp = await preview;
  let thumb = '';
  if (temp) {
    const name = id + '-small.jpg';
    try {
      await FS.moveFile(temp, root + name);
      thumb = name;
    } catch {
      await FS.unlink(temp).catch(() => {});
    }
  }
  const clip: Photo = {
    ...info,
    id,
    kind: 'video',
    duration: file.duration,
    final,
    original: '',
    thumb,
    logo: '',
    lines: [],
    videoStamped: false,
  };
  // Keep a playable library entry even if the OS interrupts a long export.
  add(clip);
  if (!s.stamp || !s.stamped) return { id, warning: false };
  const template = s.templates[s.active];
  const stamped: Photo = {
    ...clip,
    videoStamped: true,
    final: id + '.mp4',
    original: s.original ? final : '',
    logo: template.logo,
    lines: lines(s, template, info.time, info.fix, info.heading),
  };
  const output = FS.CachesDirectoryPath + '/' + id + '-stamp.png';
  try {
    const native = NativeModules.VideoStamp;
    const { width, height } = await native.dimensions(root + final);
    await render('', stamped, s, { width, height, output });
    await native.exportClip(root + final, output, root + stamped.final);
    add(stamped);
    if (!s.original) await FS.unlink(root + final).catch(() => {});
    return { id, warning: false };
  } catch (error) {
    if (__DEV__) console.warn('Video stamp failed', error);
    await FS.unlink(root + stamped.final).catch(() => {});
    return { id, warning: true };
  } finally {
    await FS.unlink(output).catch(() => {});
  }
}
