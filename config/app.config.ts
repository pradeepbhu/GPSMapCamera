import { api } from './api.config';
import { maps } from './maps.config';
import { features } from './features.config';
import { camera } from './camera.config';
import { storage } from './storage.config';
import { ads } from './ads.config';
export const APP_CONFIG = {
  name: 'GPS Map Camera',
  version: '1.0.0',
  privacy: '',
  env: __DEV__ ? 'development' : 'production',
  api,
  maps,
  features,
  camera,
  storage,
  ads,
};
