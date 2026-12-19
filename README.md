# GPS Map Camera

Read [RELEASE.md](RELEASE.md) for candidate signing, the production feature set and outstanding release checks.

React Native CLI and TypeScript for Android and iOS. The app keeps originals, rendered JPEGs and thumbnails in its own documents directory. New photos also save to the system gallery by default. Change Settings → Storage → Save photos to phone gallery to disable copies. Use Save to gallery in Details for existing photos or originals. Gallery copies can sync independently and survive app deletion. Uninstalling may remove the internal library. Share or export photos you need to keep. No account or backend is needed for offline capture.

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

Open ios/GPSMapCamera.xcworkspace for device signing. Choose your own team and bundle ID. The Podfile raises old dependency deployment targets and works around a fmt consteval incompatibility with Xcode 27. If a different project owns Metro 8081, start this one with npm start -- --port 8098 and pass --port 8098 to the native CLI. For Android USB debugging run adb reverse tcp:8098 tcp:8098 and set the debug server to localhost:8098 if needed. The default Metro port is 8081.

## Capture and export

1. Tap Get started. The camera switches between online lookups and offline GPS automatically. To use only offline GPS, turn off Automatic online lookups in Settings before opening the camera. Existing offline preferences are preserved. Camera access is required for capture. Declining foreground location leaves time and custom fields available.
2. Open Start camera. Tap the viewfinder to focus. The GPS label refreshes a fix or opens system settings if denied. A last fix can be old. Review its time and uncertainty before relying on it.
3. Use Templates to pick a layout or customize one. Editing a built-in creates a copy. Saving a template selects it automatically. A photo uses the fields available at shutter time. The shutter fires immediately. Stamp rendering can wait up to 2.5 seconds for the matching map tile. The app never alters an old JPEG when new information arrives.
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

Release outputs in dist include GPSMapCamera.apk (signed Android candidate), GPSMapCamera.aab (upload bundle), GPSMapCamera-iOS-unsigned.zip (unsigned device app) and GPSMapCamera-source.zip. The older GPSMapCamera-arm64.apk is a debug-key preview. The source archive excludes generated build trees, Pods, node_modules and local machine configuration. Regenerate it with scripts/package-source.sh. Run npm ci and pod install after extraction.

## Interface and previews

The dashboard opens the camera, switches stamp styles and shows recent local photos. The bottom navigation provides quick access to the gallery, history and stamps. Select a style to enable it or choose Customize for the live example. In Gallery, select photos and tap PDF, then enter a title and tap Create PDF.

The original travel illustrations are bundled in assets. They appear on entry screens and in sample previews only. The UI is shared through src/components/design.tsx and src/components/ui.tsx. For local screenshots see dist/GPSMapCamera-screens.zip. The photos and coordinates in these screenshots are from a test emulator.

### Android debug installation

Android debug APKs include a fallback JS bundle and assets. A cold launch uses Metro when reachable and falls back to the packaged snapshot when disconnected. The Android debug snapshot uses the same map and weather providers as Metro. Release builds use the endpoints in config/release.json. Rebuild with `npm run android` to refresh the offline snapshot. For live edits while the emulator is offline, run `adb reverse tcp:8081 tcp:8081` for that device, set the React Native dev server host to `localhost:8081` in Dev Settings and reload with Metro running.

Run `npm run android` to install and launch GPS Map Camera (Dev), package `com.gpsmapcamera.debug`. The release app stays on `com.gpsmapcamera`. Each installation has independent permissions, photos and settings. The script passes `--appIdSuffix debug` so the CLI opens the development app even when both are installed. For a direct CLI invocation use `npx react-native run-android --appIdSuffix debug`.

## Camera and video
Use PHOTO for stamped images or VIDEO for local MP4 clips. Pinch the preview to zoom within the active lens limits, or tap a zoom preset. Tap to focus on supported cameras. The flashlight stays on continuously on supported lenses. Turn it off to use photo flash modes.

Video starts muted. Tap the microphone to request audio access. Use pause and resume during recording, then tap the square to save. The gallery player has native playback controls. With stamping enabled, videos use the selected photo template. Wait for the desired map, address and weather before starting. The app burns the start-time stamp into every frame. Keep the app open during export. If Keep original is enabled, choose Stamped or Original before sharing. A failed export preserves the unstamped original. PDF reports accept photo selections only.

Rebuild native apps after installing dependencies. Run pod install from ios for the video player. Check both cameras, torch, pinch, silent and sound recording, interruption, playback and sharing on real devices before distribution.

## Camera availability checks

The camera checks system location and network availability on entry, while active and at capture. An amber notice offers settings or retry when location is disabled, permission is denied or GPS is unavailable. An accuracy radius over 100 metres triggers a warning. Readings older than 60 seconds are labelled as last known. Invalid coordinates and timestamps are discarded. When device location is off, new captures omit coordinates.

Network loss pauses live lookups. Cached details can still be shown according to the offline setting. Connectivity returning retries lookups for the current fix if online lookups are enabled. Network status indicates a validated connection on Android and an available network path on iOS. Individual providers may still be unavailable. Camera capture remains available without a location fix or network.
