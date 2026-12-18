# GPS Map Camera

React Native CLI and TypeScript for Android and iOS. The app keeps originals, rendered JPEGs and thumbnails in its own documents directory. Uninstalling may remove this library. Share or export photos you need to keep. No account or backend is needed for offline capture.

## Install

Use Node 20.19.4 or newer, npm, JDK 17, Android SDK 36, build tools 36.0.0, NDK 27.1.12297006 and CMake. Set ANDROID_HOME and include platform-tools in PATH. The Gradle wrapper supplies Gradle 8.14.3. The project uses Kotlin 2.1.20, React Native 0.81.5, React 19.1, Hermes and the New Architecture. Keep the lockfile. The development machine used Node 26.12, Zulu 17, Xcode 27.3 and CocoaPods 1.17. macOS with the iOS SDK and simulator runtime is required for iOS. Deployment targets are Android API 24 and iOS 15.1.

~~~sh
npm ci
npm run typecheck
npm run lint
npm test -- --runInBand
npm start
~~~

Use another terminal for the desired native target.

~~~sh
npm run android
# macOS
(cd ios && pod install)
npm run ios
~~~

Open ios/GPSMapCamera.xcworkspace for device signing. Choose your own team and bundle ID. The Podfile raises old dependency deployment targets and works around a fmt consteval incompatibility with Xcode 27. If a different project owns Metro 8081, start this one with npm start -- --port 8098 and pass --port 8098 to the native CLI. For Android USB debugging run adb reverse tcp:8098 tcp:8098 and set the debug server to localhost:8098 if needed. This workspace's emulator was configured for 8098.

## Capture and export

1. Choose offline GPS or opt into online lookups. Camera access is required for capture. Declining foreground location leaves time and custom fields available.
2. Open Start camera. Tap the viewfinder to focus. The GPS label refreshes a fix or opens system settings if denied. A last fix can be old. Review its time and uncertainty before relying on it.
3. Use Templates to pick a layout or customize one. Editing a built-in creates a copy. The first saved template is selected automatically. A photo uses the fields available at shutter time. The app never waits for online data or alters an old JPEG when new information arrives.
4. Tap a gallery thumbnail for details. Hold to select. Filter by inclusive local YYYY-MM-DD dates and a location substring, then Select all to make a report or share the filtered images. PDF exports use the final copy. History groups lead to a photo or filtered grid.
5. Settings clears provider caches or deletes photos, logos and custom templates. Shared copies remain outside the app. Stored coordinates, rendered stamps and originals can reveal the capture location.

## Design

- App.tsx owns the navigation stack and entry flow. Screens read Redux settings and metadata persisted with MMKV. Files are referenced by name to survive document path changes.
- Vision Camera takes a still at the selected device's maximum photo format. Native image resizing normalizes orientation before Skia lays out paragraphs, square map tiles, a marker and an aspect-preserving watermark on an offscreen surface. The stamped file is a JPEG with rendered pixels. EXIF preservation is limited to the separate original. A composition failure retains the original.
- LocationService caches rounded coordinate lookups, deduplicates requests, times out and handles HTTP 429. A single XYZ tile and projected marker give a static preview without a native Google Maps dependency. No interactive map SDK is included. Maps can disappear from history after cache eviction. Pixels already exported remain.
- PDFService generates downsampled report pages and invokes the system share sheet. Large selections still accumulate HTML and base64 in memory. Prefer small batches on memory-constrained devices.
- See API_KEYS_SETUP.md for every provider and build switch. See DEVELOPMENT_PROGRESS.md for test evidence and remaining work.

## Build

~~~sh
cd android
./gradlew :app:assembleDebug
# Self-contained local preview, explicitly signed with the development key
./gradlew :app:assembleRelease -PlocalPreview -PreactNativeArchitectures=arm64-v8a
# Production bundle after configuring upload signing
./gradlew :app:bundleRelease
~~~

For production, keep GPS_STORE_FILE (absolute keystore path), GPS_STORE_PASSWORD, GPS_KEY_ALIAS and GPS_KEY_PASSWORD in private Gradle properties outside this repository or inject them through CI. Without signing configuration, production outputs are unsigned. Never distribute localPreview as a store release. Use a distinct application ID, version codes, licensed providers, your own privacy disclosures and reviewed ad consent settings.

~~~sh
cd ios
xcodebuild -workspace GPSMapCamera.xcworkspace -scheme GPSMapCamera -configuration Release -destination 'generic/platform=iOS' CODE_SIGNING_ALLOWED=NO build
# With your own signing identity, provisioned app ID and team
xcodebuild -workspace GPSMapCamera.xcworkspace -scheme GPSMapCamera -configuration Release -destination 'generic/platform=iOS' -archivePath build/GPSMapCamera.xcarchive archive
~~~

Export signed archives in Xcode Organizer. Run swift scripts/AppIcon.swift from the repository root to regenerate the app icons on macOS.

## Troubleshooting

- A simulator may have no camera or compass. Use a physical device for sensor tests. A blank GPS field can also mean disabled system location, revoked permission or no fix. Refresh after moving outdoors.
- Check online lookup consent, network access, provider quotas and configured endpoints when optional fields are absent. Public demo endpoints can throttle or reject traffic. Review API_KEYS_SETUP.md before commercial use.
- If stamping falls back to the original, check free storage, maximum texture size and memory on the target device. A large export can fail under memory pressure. Retry with fewer images.
- After native changes reinstall Pods and rebuild. If autolinking data is stale after changing ad IDs, remove generated android/build and android/app/.cxx directories and rebuild. Never put private tokens or signing files in the JS bundle.

## Local deliverables

The dist directory holds GPSMapCamera-arm64.apk (local preview), GPSMapCamera-iOS-unsigned.zip (unsigned device app) and GPSMapCamera-source.zip. The source archive excludes generated build trees, Pods, node_modules and local machine configuration. Regenerate it with scripts/package-source.sh. Run npm ci and pod install after extraction.
