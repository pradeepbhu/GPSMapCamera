import { elapsed, pinchZoom } from '../src/services/video/controls';
test('pinch uses the starting zoom and clamps at both lens limits', () => {
  expect(pinchZoom(2, 1.5, 1, 8)).toBe(3);
  expect(pinchZoom(3, 0.5, 1, 8)).toBe(1.5);
  expect(pinchZoom(1, 0.2, 1, 8)).toBe(1);
  expect(pinchZoom(5, 2, 1, 8)).toBe(8);
});
test('elapsed time stays readable across minute boundaries', () => {
  expect(elapsed(0)).toBe('00:00');
  expect(elapsed(59.99)).toBe('00:59');
  expect(elapsed(60)).toBe('01:00');
  expect(elapsed(3661)).toBe('61:01');
});
