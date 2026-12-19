# Release candidate 1.0.0

This project builds an ad-free candidate. The publisher label uses the app name and the support link points to the public project issue tracker. No publisher email has been assumed. Confirm the owner, production IDs and version numbers before submission.

## Build and verify

~~~sh
npm ci
npm run typecheck
npm run lint
npm test -- --runInBand
npm audit --omit=dev
node scripts/privacy-page.js
scripts/android-release.sh --candidate
python3 scripts/verify-android.py
node scripts/release-check.js --artifacts
~~~

Use Node 20.19.4 or newer, JDK 17, Android SDK 36, Python 3 and a configured ANDROID_HOME. The release check deliberately returns a non-zero result when a hosted privacy policy is missing. It checks required configuration and cannot establish publisher rights or store acceptance.

### Android

The candidate build uses a new local upload key under ~/.config/GPSMapCamera/candidate. The password file and PKCS12 file are owner-only. Keep a secure, separate backup before adopting this identity. Do not commit or share the private files. upload.pem contains the public certificate. An authorized developer starting a new identity on a clean machine can run scripts/android-release.sh --create-local-key once. Never regenerate an existing upload identity to update an app.

For an existing listing, configure GPS_STORE_FILE, GPS_STORE_PASSWORD, GPS_KEY_ALIAS and GPS_KEY_PASSWORD in your private Gradle properties and run scripts/android-release.sh without --candidate. Compare its signer with your registered upload certificate. Check that the version code exceeds the last release. Store artifacts use com.gpsmapcamera. Debug-signed previews and candidate builds of the same package cannot update each other. For QA, prefer a separate emulator or test phone to prevent accidental data loss.

### iOS

Install Pods, then open ios/GPSMapCamera.xcworkspace. The default bundle ID is com.gpsmapcamera. Set a registered identifier, signing team and distribution profile in Xcode. Build an archive using the commands in README.md. The unsigned device build is for inspection and further signing work. It is not an installable IPA.

### Services and privacy

The online option in a release uses the OS geocoder by default. Android runs the lookup on a worker thread. iOS uses Core Location and formats the result with Contacts without reading an address book. Coordinates are rounded to four decimals for lookup. The offline option bypasses the service, including when an old fix is shown. Android and iOS location providers may not resolve an address. Capture uses the available data at shutter time.

The actual feature and endpoint settings for distribution are in config/release.json. The current candidate requests one visible OpenStreetMap tile on demand when location access, online lookups and map stamping are enabled. Keep the attribution visible. Review the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) before distribution. For high traffic configure a dedicated HTTPS tileTemplate and matching tileCredit. Weather requires a separate weatherEndpoint. The addressEndpoint option adds a custom geocoder choice. Changing ads also requires reinstalling Pods, refreshing Android autolinking and reviewing consent, manifests, analytics disclosures and the privacy notice.

Review config/privacy.json and config/release.json for actual operations. Generate docs/privacy.html, host it at a public HTTPS URL controlled by the publisher, add the URL to privacyUrl and rebuild. The bundled notice works without a network. Supply a monitored private support channel before collecting sensitive reports. The tracker is public. Review backup behavior and make sure store disclosures match the delivered build.

### Manual validation

- On physical Android and iOS devices test fresh install, upgrade, location denied and camera denied, permission revocation and approximate GPS.
- Test airplane mode with and without a last fix. Check the date on last fixes. Test foreground and background transitions and sensor calibration.
- Exercise front and rear cameras, rotation, flash, low storage, high-resolution photos, transparent logos and long multilingual addresses. Compare final pixels to the untouched original. Profile peak memory during capture and PDF generation.
- Check sharing and deletion on a disposable device. Verify multi-page output, offline report content, regional date formats and cache cleanup. Exports are limited to 32 pictures per PDF to bound memory consumption.
- Run internal distribution tests with the intended signing credentials. Record device models and results before store submission.
