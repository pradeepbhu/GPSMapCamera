import {
  allowLookup,
  currentFix,
  problem,
  validFix,
} from '../src/services/location/availability';
const point = { lat: 0, lon: 0, time: 10000, accuracy: 8 };
test('device location switch and permission denial take priority over connectivity', () => {
  expect(problem(false, 'GPS denied', point, true)).toBe('off');
  expect(problem(true, 'GPS denied', undefined, true)).toBe('denied');
});
test('offline capture keeps a valid GPS fix and reconnect clears the warning', () => {
  expect(problem(true, '', point, true)).toBe('offline');
  expect(problem(true, '', point, false)).toBeUndefined();
  expect(currentFix(point, 70000)).toBe(point);
});
test('an aging fix is labelled without mutating the captured data', () => {
  const old = currentFix(point, 70001);
  expect(problem(true, '', old, false)).toBe('stale');
  expect(point).not.toHaveProperty('cached');
  expect(currentFix({ ...point, cached: true }, 11000)?.cached).toBe(true);
});
test('invalid coordinates, accuracy and implausible timestamps are rejected', () => {
  for (const patch of [
    { lat: 91 },
    { lon: -181 },
    { accuracy: -1 },
    { accuracy: NaN },
    { time: 0 },
    { time: 20000 },
  ]) {
    expect(validFix({ ...point, ...patch }, 10000)).toBe(false);
  }
});
test('distinguishes timeout, unavailable and low accuracy', () => {
  expect(problem(true, 'GPS timeout', undefined, false)).toBe('timeout');
  expect(problem(true, 'GPS unavailable', undefined, false)).toBe(
    'unavailable',
  );
  expect(problem(true, '', { ...point, accuracy: 250 }, false)).toBe('weak');
});

test('automatic lookups wait for connectivity and resume without changing the preference', () => {
  expect(
    [undefined, false, true, false, true].map(network =>
      allowLookup(true, network, point, 11000),
    ),
  ).toEqual([false, false, true, false, true]);
});
test('offline preferences and old fixes prevent online requests even after reconnect', () => {
  expect(allowLookup(false, true, point, 11000)).toBe(false);
  expect(allowLookup(true, true, { ...point, cached: true }, 11000)).toBe(
    false,
  );
  expect(allowLookup(true, true, point, 71000)).toBe(false);
});
