import type { Fix, Settings } from '../store';
import type { Stamp } from '../templates';
export function heading(h: number) {
  const d = ((Math.round(h) % 360) + 360) % 360;
  return (
    ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(d / 45) % 8] +
    ' ' +
    d +
    '°'
  );
}
export function coords(f: Fix, dms = false) {
  return [f.lat, f.lon]
    .map((v, i) => {
      if (!dms) return v.toFixed(6);
      const a = Math.round(Math.abs(v) * 3600);
      return (
        Math.floor(a / 3600) +
        '°' +
        Math.floor((a % 3600) / 60) +
        '′' +
        (a % 60) +
        '″' +
        (i ? 'EW' : 'NS')[v < 0 ? 1 : 0]
      );
    })
    .join('  ');
}
export const day = (t: number) => {
  const d = new Date(t);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
};
export function lines(
  s: Settings,
  t: Stamp,
  time: number,
  f?: Fix,
  h?: string,
) {
  const d = new Date(time);
  return [
    t.address && f?.address,

    t.coordinates &&
      (f
        ? coords(f, s.dms) + '  ±' + Math.ceil(f.accuracy) + ' m'
        : 'Location unavailable'),
    f?.cached && 'Last fix · ' + new Date(f.time).toLocaleString(),
    t.date &&
      (s.iso ? day(time) : d.toLocaleDateString()) +
        '  ' +
        d.toLocaleTimeString(undefined, { hour12: !s.h24 }),
    [t.heading && h, t.weather && s.showWeather && f?.weather]
      .filter(Boolean)
      .join('   '),
    t.text,
  ].filter(Boolean) as string[];
}
export function weather(w: any, c: boolean) {
  const k = w.weather_code;
  return (
    (k === 0
      ? '☀ Clear'
      : k <= 3
      ? '☁ Cloudy'
      : k <= 48
      ? 'Fog'
      : k <= 67
      ? 'Rain'
      : k <= 77
      ? 'Snow'
      : k <= 82
      ? 'Showers'
      : k <= 86
      ? 'Snow'
      : 'Storm') +
    ' ' +
    Math.round(c ? w.temperature_2m : w.temperature_2m * 1.8 + 32) +
    (c ? '°C' : '°F') +
    ' · ' +
    w.relative_humidity_2m +
    '% · ' +
    Math.round(w.wind_speed_10m) +
    ' km/h'
  );
}
export function address(r: any) {
  const a = r.address || {};
  const components = r.results?.[0]?.address_components;
  const google = (type: string) =>
    Array.isArray(components)
      ? components.find(field => field.types?.includes(type))?.long_name
      : undefined;
  const formattedAddress =
    r.display_name || r.results?.[0]?.formatted_address || r.formattedAddress;
  return {
    address: formattedAddress,
    formattedAddress,
    city: a.city || a.town || a.village || r.city || google('locality'),
    houseNumber: a.house_number,
    street: a.road,
    locality: a.suburb,
    district: a.county,
    state: a.state,
    postalCode: a.postcode,
    country: a.country || r.country || google('country'),
  };
}
