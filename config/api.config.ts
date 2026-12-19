import { developmentProviders } from './developmentProviders';
import release from './release.json';
export const api = {
  gps: { timeout: 15000, highAccuracy: true },
  timeout: 6500,
  agent:
    'GPSMapCamera/1.0 (com.gpsmapcamera; +https://github.com/pradeepbhu/GPSMapCamera)',
  geocoding: {
    default: developmentProviders ? 'nominatim' : 'device',
    nominatim: developmentProviders
      ? 'https://nominatim.openstreetmap.org/reverse'
      : '',
    google: 'https://maps.googleapis.com/maps/api/geocode/json',
    key: '',
    custom: release.addressEndpoint,
  },
  weather: {
    default: 'open-meteo',
    url: developmentProviders
      ? 'https://api.open-meteo.com/v1/forecast'
      : release.weatherEndpoint,
    custom: '',
    key: '',
    ttl: 1800000,
  },
};
