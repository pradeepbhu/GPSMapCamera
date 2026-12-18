import { Skia, ImageFormat, SkImage } from '@shopify/react-native-skia';
import FS from 'react-native-fs';
import Resize from '@bam.tech/react-native-image-resizer';
import { Photo, Settings, root, uri, add } from '../../store';
import { lines } from '../format';
import type { PhotoFile } from 'react-native-vision-camera';
async function decode(path?: string) {
  if (!path) return;
  try {
    const data = await Skia.Data.fromURI(path);
    const im = Skia.Image.MakeImageFromEncoded(data);
    data.dispose?.();
    return im || undefined;
  } catch {
    return;
  }
}
export async function scaled(path: string, n: number) {
  return Resize.createResizedImage(path, n, n, 'JPEG', 82, 0, null, false, {
    mode: 'contain',
    onlyScaleDown: true,
  });
}
async function render(path: string, p: Photo, s: Settings) {
  const t = s.templates[s.active],
    f = p.fix;
  const im = await decode(path);
  if (!im) throw Error('decode');
  const w = im.width(),
    h = im.height(),
    surface = Skia.Surface.MakeOffscreen(w, h);
  if (!surface) {
    im.dispose?.();
    throw Error('memory');
  }
  const map = t.map && s.showMap ? await decode(f?.map) : undefined,
    logo = p.logo ? await decode(uri(p.logo)) : undefined;
  const paint = Skia.Paint(),
    rect = Skia.XYWHRect,
    c = surface.getCanvas();
  function box(
    x: number,
    y: number,
    width: number,
    height: number,
    color: string,
    alpha = 1,
  ) {
    paint.setColor(Skia.Color(color));
    paint.setAlphaf(alpha);
    c.drawRect(rect(x, y, width, height), paint);
  }
  function draw(img: SkImage, x: number, y: number, size: number, opacity = 1) {
    const k = size / Math.max(img.width(), img.height());
    paint.setAlphaf(opacity);
    c.drawImageRect(
      img,
      rect(0, 0, img.width(), img.height()),
      rect(x, y, img.width() * k, img.height() * k),
      paint,
    );
  }
  function paragraph(
    str: string,
    size: number,
    width: number,
    color = t.color,
  ) {
    const b = Skia.ParagraphBuilder.Make()
      .pushStyle({ fontSize: size, color: Skia.Color(color) })
      .addText(str);
    const a = b.build();
    b.dispose?.();
    a.layout(width);
    return a;
  }
  try {
    c.drawImage(im, 0, 0);
    const u = Math.min(w, h) / 100,
      pad = 2 * u,
      m = map ? 21 * u : 0,
      l = logo ? t.logoSize * u : 0,
      left = pad + (m ? m + pad : 0) + (!t.logoRight && l ? l + pad : 0),
      width = w - left - pad - (t.logoRight && l ? l + pad : 0);
    let size = 3.25 * u * t.size;
    let text = paragraph(p.lines.join('\n'), size, width);
    while (text.getHeight() > h * 0.55 && size > u) {
      text.dispose?.();
      size *= 0.89;
      text = paragraph(p.lines.join('\n'), size, width);
    }
    const height = Math.max(m, l, text.getHeight()) + pad * 2,
      y = t.top ? 0 : h - height;
    box(0, y, w, height, t.background, t.opacity);
    text.paint(c, left, y + pad);
    text.dispose?.();
    if (map && f) {
      draw(map, pad, y + pad, m);
      paint.setColor(Skia.Color('#E63734'));
      c.drawCircle(
        pad + m * (f.x ?? 0.5),
        y + pad + m * (f.y ?? 0.5),
        u,
        paint,
      );
      if (f.credit) {
        const a = paragraph(f.credit, 1.36 * u, m, '#102935');
        const top = y + pad + m - a.getHeight();
        box(pad, top, m, a.getHeight(), 'white');
        a.paint(c, pad, top);
        a.dispose?.();
      }
    }
    if (logo)
      draw(
        logo,
        t.logoRight ? w - pad - l : left - l - pad,
        y + pad,
        l,
        t.logoOpacity,
      );
    surface.flush();
    const out = surface.makeImageSnapshot();
    try {
      await FS.writeFile(
        root + p.final,
        out.encodeToBase64(ImageFormat.JPEG, s.quality),
        'base64',
      );
    } finally {
      out.dispose?.();
    }
  } finally {
    paint.dispose?.();
    logo?.dispose?.();
    map?.dispose?.();
    im.dispose?.();
    surface.dispose?.();
  }
}
export async function save(
  file: PhotoFile,
  s: Settings,
  time: number,
  fix?: Photo['fix'],
  heading?: string,
) {
  const id = String(time),
    t = s.templates[s.active],
    raw = id + '-original.jpg',
    stamp = s.stamp && s.stamped;
  const p: Photo = {
    id,
    time,
    fix,
    heading,
    original: raw,
    final: raw,
    thumb: id + '-small.jpg',
    logo: t.logo,
    lines: lines(s, t, time, fix, heading),
  };
  const path = file.path.replace(/^file:\/\//, '');
  await FS.moveFile(path, root + raw);
  let warning = false;
  if (stamp) {
    p.final = id + '.jpg';
    try {
      const n = Math.max(file.width, file.height);
      const normalized = await Resize.createResizedImage(
        uri(raw),
        n,
        n,
        'JPEG',
        100,
        0,
        null,
        false,
        { mode: 'contain', onlyScaleDown: true },
      );
      try {
        await render(normalized.uri, p, s);
      } finally {
        await FS.unlink(normalized.path).catch(() => {});
      }
      if (!s.original) {
        await FS.unlink(root + raw);
        p.original = '';
      }
    } catch {
      p.final = raw;
      warning = true;
    }
  }
  try {
    const thumb = await scaled(uri(p.final), s.thumb);
    await FS.moveFile(thumb.path, root + p.thumb);
  } catch {
    p.thumb = p.final;
  }
  add(p);
  return { id, warning };
}
