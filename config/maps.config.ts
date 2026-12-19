import { developmentProviders } from './developmentProviders';
import release from './release.json';
export const maps = {
  license: 'https://www.openstreetmap.org/copyright',
  provider: 'osm',
  tile: developmentProviders
    ? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
    : release.tileTemplate,
  custom: '',
  credit: release.tileCredit || '© OpenStreetMap contributors',
  customCredit: '',
  google: 'https://maps.googleapis.com/maps/api/staticmap',
  key: '',
  zoom: 15,
  ttl: 7 * 86400000,
};
