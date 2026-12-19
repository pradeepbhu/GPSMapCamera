test('release configuration excludes development providers and native ads by default', () => {
  const development = __DEV__;
  try {
    Object.assign(globalThis, { __DEV__: false });
    jest.isolateModules(() => {
      const { APP_CONFIG: c } = require('../config/app.config');
      const release = require('../config/release.json');
      expect(c.env).toBe('production');
      expect(c.api.geocoding.nominatim).toBe('');
      expect(c.api.geocoding.default).toBe('device');
      expect(c.maps.tile).toBe(release.tileTemplate);
      expect(c.features.maps).toBe(true);
      expect(c.maps.tile).toMatch(/^https:\/\//);
      expect(c.maps.credit).toBeTruthy();
      expect(c.api.weather.url).toBe(release.weatherEndpoint);
      if (!release.ads)
        expect(
          require('../react-native.config.js').dependencies[
            'react-native-google-mobile-ads'
          ].platforms,
        ).toEqual({ android: null, ios: null });
    });
  } finally {
    Object.assign(globalThis, { __DEV__: development });
  }
});

test('a bundled Android debug build keeps map and weather without Metro', () => {
  const development = __DEV__;
  const { NativeModules } = require('react-native');
  const previous = NativeModules.MediaExport;
  try {
    Object.assign(globalThis, { __DEV__: false });
    NativeModules.MediaExport = { debugBuild: true };
    jest.isolateModules(() => {
      const { APP_CONFIG: c } = require('../config/app.config');
      expect(c.features.maps).toBe(true);
      expect(c.maps.tile).toContain('openstreetmap');
      expect(c.api.weather.url).toContain('open-meteo');
    });
  } finally {
    NativeModules.MediaExport = previous;
    Object.assign(globalThis, { __DEV__: development });
  }
});
