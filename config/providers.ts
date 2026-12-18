import { APP_CONFIG as C } from './app.config';
import type { Settings } from '../src/store';
export const choices = {
  geo: ['nominatim', 'google', 'custom'],
  map: ['osm', 'google', 'custom'],
  weather: ['open-meteo', 'custom'],
};
export const supportsSatellite = (s: Settings) =>
  s.mapProvider === 'google' && !!C.maps.key;
export const missingProvider = (s: Settings) =>
  (s.mapProvider === 'google' && !C.maps.key) ||
  (s.geo === 'google' && !C.api.geocoding.key) ||
  (s.mapProvider === 'custom' && !C.maps.custom) ||
  (s.geo === 'custom' && !C.api.geocoding.custom) ||
  (s.weatherProvider === 'custom' && !C.api.weather.custom);
