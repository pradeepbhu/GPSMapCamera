import release from './release.json';
import { api } from './api.config';
import { maps } from './maps.config';
import { features } from './features.config';
import { camera } from './camera.config';
import { storage } from './storage.config';
import { ads } from './ads.config';
export const APP_CONFIG = {
  name: 'GPS Map Camera',
  version: '1.0.0',
  privacy: release.privacyUrl,
  publisher: release.publisher,
  support: release.supportEmail,
  supportUrl: release.supportUrl,
  lookupDescription:
    'Online address lookup may send coordinates to your device’s geocoding service.' +
    (features.maps || features.weather
      ? ' Enabled map and weather providers may receive your location.'
      : ''),
  env: __DEV__ ? 'development' : 'production',
  api,
  maps,
  features,
  camera,
  storage,
  ads,
};
