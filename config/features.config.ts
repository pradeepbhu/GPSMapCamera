import { developmentProviders } from './developmentProviders';
import release from './release.json';
export const features = {
  camera: true,
  gps: true,
  offlineGps: true,
  weather: developmentProviders || !!release.weatherEndpoint,
  maps: developmentProviders || !!release.tileTemplate,
  compass: true,
  customLogo: true,
  gallery: true,
  history: true,
  pdfExport: true,
  ads: release.ads,
};
