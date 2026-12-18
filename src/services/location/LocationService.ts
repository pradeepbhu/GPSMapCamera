import { PermissionsAndroid as P, Platform } from 'react-native';
import GPS from 'react-native-geolocation-service';
import FS from 'react-native-fs';
import { db, Fix, Settings } from '../../store';
import { APP_CONFIG as C } from '../../../config/app.config';
import { address, weather } from '../format';
import { mapRequest } from '../maps/MapService';
const api = C.api;
export async function permission() {
  if (Platform.OS === 'ios')
    return (await GPS.requestAuthorization('whenInUse')) === 'granted';
  const r = await P.requestMultiple([
    P.PERMISSIONS.ACCESS_FINE_LOCATION,
    P.PERMISSIONS.ACCESS_COARSE_LOCATION,
  ]);
  return Object.values(r).includes('granted');
}
export const cached = (s: Settings): Fix | undefined =>
  s.offline && C.features.offlineGps
    ? JSON.parse(db.getString('fix') || 'null') || undefined
    : undefined;
let generation = 0;
function cacheName(key: string) {
  let h = 2166136261;
  for (const char of key) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16);
}
const pending = new Map<string, Promise<any>>();
async function request(
  key: string,
  url: string,
  s: Settings,
  ttl: number,
  image = false,
) {
  const current = generation;
  const old =
    (s.offline && C.features.offlineGps) || s.online
      ? JSON.parse(db.getString(key) || 'null')
      : null;
  if (
    old &&
    (!image || (await FS.exists(old.v.replace('file://', '')))) &&
    Date.now() - old.t < ttl
  )
    return old;
  if (
    !s.online ||
    (db.getNumber('backoff:' + key.split(':')[0]) || 0) > Date.now()
  )
    return s.offline &&
      C.features.offlineGps &&
      (!image || !old || (await FS.exists(old.v.replace('file://', ''))))
      ? old
      : null;
  if (pending.has(key)) return pending.get(key);
  const job = (async () => {
    const ac = new AbortController(),
      timer = setTimeout(() => ac.abort(), api.timeout);
    try {
      if (key.startsWith('addr:nominatim')) {
        if (Date.now() - (db.getNumber('last') || 0) < 1500) return old;
        db.set('last', Date.now());
      }
      const headers = { 'User-Agent': api.agent };
      let v;
      if (image) {
        const path = FS.CachesDirectoryPath + '/gps-' + cacheName(key) + '.png';
        const dl = FS.downloadFile({
          fromUrl: url,
          toFile: path + '.part',
          headers,
          readTimeout: api.timeout,
          connectionTimeout: api.timeout,
        });
        ac.signal.onabort = () => FS.stopDownload(dl.jobId);
        const result = await dl.promise;
        if (result.statusCode !== 200) {
          if (result.statusCode === 429)
            db.set('backoff:map', Date.now() + 60000);
          await FS.unlink(path + '.part').catch(() => {});
          throw Error();
        }
        if (current !== generation) {
          await FS.unlink(path + '.part');
          return null;
        }
        if (await FS.exists(path)) await FS.unlink(path);
        await FS.moveFile(path + '.part', path);
        v = 'file://' + path;
      } else {
        const res = await fetch(url, { headers, signal: ac.signal });
        if (res.status === 429)
          db.set('backoff:' + key.split(':')[0], Date.now() + 60000);
        if (!res.ok) throw Error();
        v = await res.json();
      }
      const entry = { t: Date.now(), v };
      if (current === generation) db.set(key, JSON.stringify(entry));
      return entry;
    } catch {
      return s.offline && C.features.offlineGps ? old : null;
    } finally {
      clearTimeout(timer);
    }
  })();
  pending.set(key, job);
  try {
    return await job;
  } finally {
    pending.delete(key);
  }
}
export function enrich(f: Fix, s: Settings, patch: (v: Partial<Fix>) => void) {
  const { lat, lon } = f,
    q = '?lat=' + lat + '&lon=' + lon,
    g = api.geocoding,
    w = api.weather;
  const url =
    s.geo === 'google'
      ? g.key
        ? g.google + '?latlng=' + lat + ',' + lon + '&key=' + g.key
        : ''
      : s.geo === 'nominatim'
      ? g.nominatim + q + '&format=jsonv2'
      : g.custom && g.custom + q;
  if (url)
    request(
      'addr:' + s.geo + lat.toFixed(4) + ',' + lon.toFixed(4),
      url,
      s,
      86400000,
    ).then(r => {
      if (r?.v) {
        const match = address(r.v);
        if (typeof match.address === 'string') patch(match);
      }
    });
  const base = s.weatherProvider === 'custom' ? w.custom : w.url;
  if (C.features.weather && s.showWeather && base)
    request(
      'weather:' + s.weatherProvider + lat.toFixed(2) + ',' + lon.toFixed(2),
      base +
        '?latitude=' +
        lat +
        '&longitude=' +
        lon +
        '&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m' +
        (w.key ? '&apikey=' + w.key : ''),
      s,
      w.ttl,
    ).then(r => {
      if (
        r?.v?.current &&
        [
          r.v.current.temperature_2m,
          r.v.current.relative_humidity_2m,
          r.v.current.wind_speed_10m,
          r.v.current.weather_code,
        ].every(Number.isFinite)
      )
        patch({
          weather:
            weather(r.v.current, s.celsius) +
            (Date.now() - r.t > w.ttl ? ' (cached)' : ''),
          observed: r.t,
        });
    });
  const m = mapRequest(f, s);
  if (C.features.maps && s.showMap && m)
    request('map:' + m.url.split('&key=')[0], m.url, s, C.maps.ttl, true).then(
      r => {
        if (r?.v) patch({ map: r.v, x: m.x, y: m.y, credit: m.credit });
      },
    );
}
export async function clearCache() {
  generation++;
  pending.clear();
  for (const k of db.getAllKeys())
    if (!['settings', 'photos', 'lastAd', 'lastOpen'].includes(k)) db.delete(k);
  for (const f of await FS.readDir(FS.CachesDirectoryPath))
    if (f.name.startsWith('gps-') || /^FieldReport.*\.pdf$/.test(f.name))
      await FS.unlink(f.path);
}
