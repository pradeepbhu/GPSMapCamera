import {
  address,
  coords,
  day,
  heading,
  lines,
  weather,
} from '../src/services/format';
import { tile, mapRequest } from '../src/services/maps/MapService';
import { classic, templates } from '../src/templates';
import { APP_CONFIG as c } from '../config/app.config';
import type { Settings } from '../src/store';
jest.mock('../src/store', () => ({
  db: { getString: jest.fn(), getNumber: jest.fn(), set: jest.fn() },
}));
jest.mock('react-native-fs', () => ({}));
jest.mock('react-native-geolocation-service', () => ({}));
import { unit } from '../src/services/ads/AdsService';
import { db } from '../src/store';
import { cached, enrich } from '../src/services/location/LocationService';
const f = { lat: -12.5, lon: 45, accuracy: 7, time: 100 };
const s = {
  geo: 'nominatim',
  online: false,
  offline: true,
  showWeather: true,
  showMap: true,
  mapProvider: 'osm',
  zoomLevel: 15,
  active: 0,
  templates,
  celsius: true,
} as Settings;
test('optional services default to safe mode', () => {
  expect(c.features.ads).toBe(false);
  expect(unit('banner', { ...s, advertise: true })).toBe('');
  expect(mapRequest(f, { ...s, mapProvider: 'google' })).toBeUndefined();
});
test('cardinal boundaries wrap', () => {
  expect(heading(359.9)).toBe('N 0°');
  expect(heading(45)).toBe('NE 45°');
  expect(heading(-90)).toBe('W 270°');
});
test('format southern GPS', () => {
  expect(coords(f, true)).toBe('12°30′0″S  45°0′0″E');
  expect(coords(f)).toContain('-12.500000');
});
test('local date range key', () =>
  expect(day(new Date(2024, 1, 3).getTime())).toBe('2024-02-03'));
test('tile projection', () => {
  expect(tile({ ...f, lat: 0, lon: 0 }, 2)).toEqual({
    col: 2,
    row: 2,
    x: 0,
    y: 0,
  });
  expect(mapRequest(f, s)?.url).toMatch(/15\/\d+\/\d+.png/);
});
test('geocoder formats', () => {
  expect(
    address({ display_name: 'Town', address: { village: 'Home' } }).city,
  ).toBe('Home');
  expect(address({ results: [{ formatted_address: 'City' }] }).address).toBe(
    'City',
  );
});
test('weather in F', () =>
  expect(
    weather(
      {
        temperature_2m: 0,
        weather_code: 0,
        wind_speed_10m: 3,
        relative_humidity_2m: 45,
      },
      false,
    ),
  ).toContain('32°F'));
test('stamp omits hidden fields, marks missing GPS', () => {
  expect(lines(s, classic, 100)).toContain('Location unavailable');
  expect(
    lines(s, { ...classic, date: false, heading: false }, 100, f, 'N 0°'),
  ).toEqual([coords(f) + '  ±7 m']);
});
test('offline cache hydrates stamp without network', async () => {
  const fetchSpy = jest.spyOn(globalThis, 'fetch');
  (db.getString as jest.Mock).mockImplementation(k =>
    k === 'fix'
      ? JSON.stringify(f)
      : k.startsWith('addr')
      ? JSON.stringify({ t: 1, v: { display_name: 'Town' } })
      : undefined,
  );
  expect(cached(s)).toEqual(f);
  expect(cached({ ...s, offline: false })).toBeUndefined();
  const patch = jest.fn();
  enrich(f, s, patch);
  await Promise.resolve();
  expect(patch).toHaveBeenCalledWith(
    expect.objectContaining({ address: 'Town' }),
  );
  expect(fetchSpy).not.toHaveBeenCalled();
  fetchSpy.mockRestore();
});

test('deduplicates address lookups and handles provider throttling', async () => {
  const spy = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue({ ok: false, status: 429 } as Response);
  try {
    (db.getString as jest.Mock).mockReturnValue(undefined);
    const options = { ...s, online: true, showMap: false, showWeather: false };
    const patch = jest.fn();
    enrich(f, options, patch);
    enrich(f, options, patch);
    await new Promise<void>(resolve => setTimeout(resolve, 0));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(db.set).toHaveBeenCalledWith('backoff:addr', expect.any(Number));
    expect(patch).not.toHaveBeenCalled();
  } finally {
    spy.mockRestore();
  }
});
test('keyless Google providers skip network requests', async () => {
  const spy = jest
    .spyOn(globalThis, 'fetch')
    .mockRejectedValue(Error('offline'));
  try {
    enrich(
      f,
      {
        ...s,
        online: true,
        geo: 'google',
        mapProvider: 'google',
        showWeather: false,
      },
      jest.fn(),
    );
    await Promise.resolve();
    expect(spy).not.toHaveBeenCalled();
  } finally {
    spy.mockRestore();
  }
});
test('stale location is labelled independently of capture time', () => {
  expect(
    lines(s, classic, Date.now(), { ...f, cached: true }).join(' '),
  ).toMatch(/Last fix/);
});
