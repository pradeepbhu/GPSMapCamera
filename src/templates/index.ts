import { features } from '../../config/features.config';
export const classic = {
  name: 'Classic GPS',
  address: true,
  coordinates: true,
  date: true,
  weather: true,
  heading: true,
  map: true,
  satellite: false,
  logo: '',
  logoSize: 16,
  logoRight: true,
  logoOpacity: 1,
  text: '',
  color: '#ffffff',
  background: '#101d29',
  opacity: 0.8,
  size: 1,
  top: false,
};
export type Stamp = typeof classic;
export const templates = [
  classic,
  { ...classic, name: 'Minimal', map: false, heading: false, weather: false },
  {
    ...classic,
    name: 'Professional',
    map: false,
    background: '#163960',
    text: 'Field survey',
  },
  {
    ...classic,
    name: features.maps ? 'Satellite' : 'Survey',
    satellite: features.maps,
    background: '#443653',
    top: !features.maps,
  },
  {
    ...classic,
    name: features.weather ? 'Weather GPS' : 'Compass GPS',
    background: '#075954',
    map: false,
    size: 1.15,
  },
];
