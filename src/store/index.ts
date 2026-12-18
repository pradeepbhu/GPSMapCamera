import { configureStore, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { useSelector } from 'react-redux';
import { MMKV } from 'react-native-mmkv';
import FS from 'react-native-fs';
import { APP_CONFIG as C } from '../../config/app.config';
import { templates } from '../templates';
export const db = new MMKV();
export const root = FS.DocumentDirectoryPath + '/';
export const uri = (name: string) => 'file://' + root + name;
export type Fix = {
  lat: number;
  lon: number;
  accuracy: number;
  time: number;
  address?: string;
  city?: string;
  country?: string;
  formattedAddress?: string;
  weather?: string;
  observed?: number;
  map?: string;
  x?: number;
  y?: number;
  credit?: string;
  cached?: boolean;
};
export type Photo = {
  id: string;
  time: number;
  fix?: Fix;
  heading?: string;
  original: string;
  final: string;
  thumb: string;
  logo: string;
  lines: string[];
};
const initial = {
  ...C.camera,
  ...C.storage,
  started: false,
  online: false,
  accurate: C.api.gps.highAccuracy,
  offline: true,
  geo: C.api.geocoding.default,
  weatherProvider: C.api.weather.default,
  mapProvider: C.maps.provider,
  zoomLevel: C.maps.zoom,
  showMap: true,
  celsius: true,
  showWeather: true,
  dms: false,
  iso: false,
  h24: true,
  templates,
  active: 0,
  advertise: false,
  placements: C.ads.placements,
  test: C.ads.test,
  interval: C.ads.interval,
  openInterval: C.ads.openInterval,
};
export type Settings = typeof initial;
function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(db.getString(key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
const slice = createSlice({
  name: 'local',
  initialState: {
    s: { ...initial, ...read('settings', initial) },
    photos: read<Photo[]>('photos', []),
  },
  reducers: {
    change(state, a: PayloadAction<Partial<Settings>>) {
      Object.assign(state.s, a.payload);
    },
    add(state, a: PayloadAction<Photo>) {
      state.photos.unshift(a.payload);
    },
    remove(state, a: PayloadAction<string[]>) {
      state.photos = state.photos.filter(p => !a.payload.includes(p.id));
    },
  },
});
export const store = configureStore({ reducer: slice.reducer });
export const useLocal =
  useSelector.withTypes<ReturnType<typeof store.getState>>();
let prev = store.getState();
store.subscribe(() => {
  const v = store.getState();
  if (prev.s !== v.s) db.set('settings', JSON.stringify(v.s));
  if (prev.photos !== v.photos) db.set('photos', JSON.stringify(v.photos));
  prev = v;
});
export const change = (v: Partial<Settings>) =>
  store.dispatch(slice.actions.change(v));
export const add = (p: Photo) => store.dispatch(slice.actions.add(p));
export async function remove(photos: Photo[]) {
  for (const p of photos)
    for (const n of new Set([p.original, p.final, p.thumb]))
      if (n && (await FS.exists(root + n))) await FS.unlink(root + n);
  store.dispatch(slice.actions.remove(photos.map(p => p.id)));
}
