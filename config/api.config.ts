export const api = {
  gps: { timeout: 15000, highAccuracy: true },
  timeout: 6500,
  agent: 'GPSMapCamera/1.0 (com.gpsmapcamera)',
  geocoding: {
    default: 'nominatim',
    nominatim: 'https://nominatim.openstreetmap.org/reverse',
    google: 'https://maps.googleapis.com/maps/api/geocode/json',
    key: '',
    custom: '',
  },
  weather: {
    default: 'open-meteo',
    url: 'https://api.open-meteo.com/v1/forecast',
    custom: '',
    key: '',
    ttl: 1800000,
  },
};
