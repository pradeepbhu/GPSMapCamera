import { APP_CONFIG as C } from '../../../config/app.config';
import type { Fix, Settings } from '../../store';
export function tile(f: Fix, z: number) {
  const n = 2 ** z,
    a = ((f.lon + 180) / 360) * n,
    b =
      ((1 -
        Math.asinh(
          Math.tan(
            (Math.max(-85.0511, Math.min(85.0511, f.lat)) * Math.PI) / 180,
          ),
        ) /
          Math.PI) /
        2) *
      n;
  return { col: Math.floor(a) % n, row: Math.floor(b), x: a % 1, y: b % 1 };
}
export function mapRequest(f: Fix, s: Settings) {
  const m = C.maps,
    z = s.zoomLevel,
    p = s.mapProvider;
  if (p === 'google') {
    if (!m.key) return;
    return {
      url:
        m.google +
        '?size=384x384&zoom=' +
        z +
        '&center=' +
        f.lat +
        ',' +
        f.lon +
        '&maptype=' +
        (s.templates[s.active].satellite ? 'satellite' : 'roadmap') +
        '&key=' +
        m.key,
      x: 0.5,
      y: 0.5,
      credit: '',
    };
  }
  const url = p === 'osm' ? m.tile : m.custom;
  if (!url) return;
  const { col, row, x, y } = tile(f, z);
  return {
    url: url
      .replace('{z}', String(z))
      .replace('{x}', String(col))
      .replace('{y}', String(row)),
    x,
    y,
    credit: p === 'osm' ? m.credit : m.customCredit,
  };
}
