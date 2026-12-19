import { APP_CONFIG as C } from './app.config';
import type { Settings } from '../src/store';
export const choices = {
  geo: __DEV__
    ? ['device', 'nominatim', 'google', 'custom']
    : ['device', ...(C.api.geocoding.custom ? ['custom'] : [])],
  map: __DEV__ ? ['osm', 'google', 'custom'] : ['osm'],
  weather: __DEV__ ? ['open-meteo', 'custom'] : ['open-meteo'],
};
export const supportsSatellite = (s: Settings) =>
  s.mapProvider === 'google' && !!C.maps.key;
export const missingProvider = (s: Settings) =>
  (s.mapProvider === 'google' && !C.maps.key) ||
  (s.geo === 'google' && !C.api.geocoding.key) ||
  (s.mapProvider === 'custom' && !C.maps.custom) ||
  (s.geo === 'custom' && !C.api.geocoding.custom) ||
  (s.weatherProvider === 'custom' && !C.api.weather.custom);
