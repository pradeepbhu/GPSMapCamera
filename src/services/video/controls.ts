export function elapsed(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  return [Math.floor(total / 60), total % 60]
    .map(v => String(v).padStart(2, '0'))
    .join(':');
}
export function pinchZoom(
  start: number,
  ratio: number,
  min: number,
  max: number,
) {
  return Math.max(min, Math.min(max, start * ratio));
}
