import type { Fix } from '../../store';

export type Availability = { location?: boolean; internet?: boolean };
export type Problem =
  | 'off'
  | 'denied'
  | 'timeout'
  | 'unavailable'
  | 'stale'
  | 'weak'
  | 'offline';
export function problem(
  location: boolean | undefined,
  status: string,
  fix: Fix | undefined,
  offline: boolean,
): Problem | undefined {
  if (location === false) return 'off';
  if (status === 'GPS denied') return 'denied';
  if (fix?.cached) return 'stale';
  if (status === 'GPS timeout') return 'timeout';
  if (status === 'GPS unavailable') return 'unavailable';
  if (fix && fix.accuracy > 100) return 'weak';
  if (offline) return 'offline';
}
export function validFix(f: Fix, now: number) {
  return (
    !!f &&
    Number.isFinite(f.lat) &&
    Math.abs(f.lat) <= 90 &&
    Number.isFinite(f.lon) &&
    Math.abs(f.lon) <= 180 &&
    Number.isFinite(f.accuracy) &&
    f.accuracy >= 0 &&
    Number.isFinite(f.time) &&
    f.time > 0 &&
    f.time <= now + 5000
  );
}
export function currentFix(f: Fix | undefined, now: number) {
  if (!f || !validFix(f, now)) return;
  return f.cached || now - f.time <= 60000 ? f : { ...f, cached: true };
}

export function allowLookup(
  enabled: boolean,
  internet: boolean | undefined,
  point: Fix,
  now: number,
) {
  return (
    enabled &&
    internet === true &&
    validFix(point, now) &&
    !point.cached &&
    now - point.time <= 60000
  );
}
