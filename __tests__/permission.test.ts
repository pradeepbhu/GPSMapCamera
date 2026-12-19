import { permission } from '../src/services/location/LocationService';
import { PermissionsAndroid, Platform } from 'react-native';
jest.mock('../src/store', () => {
  const state = new Map();
  return {
    db: {
      getBoolean: (k: string) => state.get(k),
      set: (k: string, v: boolean) => state.set(k, v),
      delete: (k: string) => state.delete(k),
    },
  };
});
jest.mock('react-native-fs', () => ({}));
jest.mock('react-native-geolocation-service', () => ({}));
test('foreground transitions share one request, respect denial and observe Settings grant', async () => {
  const original = Platform.OS;
  Object.assign(Platform, { OS: 'android' });
  const check = jest
    .spyOn(PermissionsAndroid, 'check')
    .mockResolvedValue(false);
  const request = jest
    .spyOn(PermissionsAndroid, 'requestMultiple')
    .mockResolvedValue({
      [PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION]: 'denied',
    } as Awaited<ReturnType<typeof PermissionsAndroid.requestMultiple>>);
  try {
    expect(await Promise.all([permission(), permission()])).toEqual([
      false,
      false,
    ]);
    expect(await permission()).toBe(false);
    expect(request).toHaveBeenCalledTimes(1);
    check.mockResolvedValue(true);
    expect(await permission()).toBe(true);
    expect(request).toHaveBeenCalledTimes(1);
  } finally {
    Object.assign(Platform, { OS: original });
    jest.restoreAllMocks();
  }
});
