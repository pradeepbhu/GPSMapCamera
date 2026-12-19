# Provider and key setup

## Release configuration

Use config/release.json for deployment. The ads switch controls native linking and JavaScript. Set publisher, supportUrl, supportEmail and privacyUrl to the verified public contact details. addressEndpoint, tileTemplate, tileCredit and weatherEndpoint are the production overrides. Empty tile and weather settings disable those features in production. Production uses the device geocoder by default. Development endpoint settings below apply to debug builds. See [RELEASE.md](RELEASE.md) for validation.

No keys are needed for offline capture, file storage, templates, gallery or reports. Online lookup is opt-in on first launch and in Settings. Treat every value bundled with a mobile app as public. Use restricted client keys only where a service supports them. Keep unrestricted server keys, payment credentials and signing secrets outside the app. Route private operations through a protected service if required.

## Configuration reference

- config/app.config.ts assembles APP_CONFIG. name and version are the UI identity. privacy is the public policy URL. env follows the React Native development flag. Android versionName, iOS MARKETING_VERSION, native display names and package.json are separate packaging values.
- config/features.config.ts gates camera, gps, offlineGps (last fix reuse), weather, maps, compass, customLogo selection, gallery and history entry points, pdfExport and ads. Existing saved photos can still contain previously enabled fields.
- config/camera.config.ts sets front (selfie default), flash (off, auto or on), quality (JPEG 1–100), grid, stamp (preview and render), zoom (show controls).
- config/storage.config.ts sets original (keep raw capture), stamped (write stamped output), thumb and report (long-edge pixel bounds for gallery and PDF), reserveBytes (free space threshold) and maxReportImages (PDF selection limit). The app always keeps a photo when stamping is unavailable.
- config/providers.ts lists provider options and capability checks. Settings defaults are copied on first run. Existing installs retain settings. For separate environments choose endpoints in config using __DEV__ or generate the config in CI before bundling.
- config/api.config.ts sets gps.timeout in milliseconds, gps.highAccuracy, HTTP timeout and agent. Replace agent with a unique client identity and contact before public use.

## Addresses

Set api.geocoding.default to device, nominatim, google or custom. The nominatim endpoint accepts lat, lon and format=jsonv2. The Google endpoint uses latlng and key from api.geocoding.key. The custom endpoint receives lat and lon and should return formattedAddress and optionally city, or a Nominatim-compatible response. Use HTTPS endpoints without a preexisting query. When using a private web-service credential, select custom and let a server hold the credential.

Public Nominatim is for limited evaluation here. Each installation throttles requests locally. This does not impose an aggregate fleet limit. Before distribution replace the public URL with a licensed or self-hosted endpoint and review attribution, caching and request limits. The app caches address responses for 24 hours.

## Map imagery

Edit config/maps.config.ts. maps.provider chooses osm, custom or google. tile is the default XYZ URL. custom is a replacement HTTPS template with {z}, {x} and {y}. Set credit or customCredit to the provider's required attribution. license links to attribution details. zoom is the initial level and ttl is the map cache lifetime in milliseconds. The camera requests one visible tile per location tile and does no area prefetch. Use an authorized production tile service that allows disk caching, permanent photo embedding and report export. The Android release candidate uses the standard OpenStreetMap tile service for on-demand previews with attribution and a seven-day cache. Review https://operations.osmfoundation.org/policies/tiles/ and use a dedicated provider before high-volume deployment.

The optional google endpoint accepts a Maps Static API key in maps.key. Satellite imagery is requested only for a satellite template and that provider. Verify licensing, retention rules and key restrictions before enabling this integration. Where persistent derivatives are prohibited, leave this provider disabled. Missing keys skip optional downloads.

## Weather

In config/api.config.ts set api.weather.default to open-meteo or custom. url and custom take Open-Meteo-compatible endpoints supporting latitude, longitude and current. The response must include current.temperature_2m, weather_code, relative_humidity_2m and wind_speed_10m. key is appended as apikey only if nonempty. ttl is the refresh interval in milliseconds. Choose a licensed commercial plan or self-hosted service when needed.

## Ads

1. Ads are off by default. app.json contains Google sample app IDs under react-native-google-mobile-ads.android_app_id and ios_app_id. Set your platform-specific AdMob app IDs there for production. App IDs contain a tilde. Keep delay_app_measurement_init enabled. react-native.config.js excludes native autolinking for platforms with no app ID. Reinstall Pods and rebuild after changing IDs.
2. In config/ads.config.ts set android and ios independently. Each object takes banner, native, interstitial, rewarded, rewardedInterstitial and appOpen unit IDs. Unit IDs contain a slash. Empty production units and sample production app IDs are skipped. Never reuse Android IDs on iOS.
3. Set ads in config/release.json to true for an ad-enabled build. provider selects admob. test defaults to the development flag. Debug builds always use SDK test units. In placements choose homeBanner, galleryBanner, native (gallery), interstitial (return from gallery to home), rewarded or rewardedInterstitial (voluntary ad-free hour) and appOpen (home foreground). Choose one rewarded format at a time. interval and openInterval are minimum time gaps in milliseconds. Placements and user opt-in are separately controlled in Advertising.
4. Publish the appropriate consent messages in the AdMob console. UMP gathers consent before JS SDK initialization. Privacy choices are available under Advertising. Validate consent withdrawal, platform privacy disclosures, failure paths and each enabled placement on test devices. No location targeting parameters are passed. Review mediation SDK requirements before adding networks.
