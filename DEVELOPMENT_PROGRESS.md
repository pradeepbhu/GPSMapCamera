# Development record

## Verified on 18 December 2026

| Area | Evidence | Further verification |
| --- | --- | --- |
| Foundation | npm install, Android ARM64 debug build and install, iOS simulator build, TypeScript and ESLint error checks succeeded. | Review Gradle deprecation and native dependency warnings before upgrading. |
| Camera | Android API 37 emulator granted camera and foreground location. A Vision Camera still was saved to private storage. Preview, camera re-entry and original retention were exercised. | Physical Android and iPhone required for autofocus, flash, front lens, rotation and capture at full hardware resolution. |
| GPS | Offline mode on the emulator produced coordinates, accuracy and a labelled cached fix. A capture before the first fix survived. | Verify permission denial, OS GPS disabled, airplane mode, movement and accuracy on hardware. |
| Map, weather, compass | Unit tests cover projection, parsing, cache reuse, missing keys, throttling, heading and weather formatting. | No live provider, compass hardware, calibration or satellite test. Static XYZ tiles replace react-native-maps. Public endpoints are development defaults. |
| Composition | Inspected an actual saved 960 × 1280 JPEG from the Android emulator. Coordinates, uncertainty and timestamps were rendered. A custom professional layout produced a top stamp and footer. | A 4032 × 3024 unit test uses mocked native APIs. Test real landscape, large sensors, custom logos, Unicode text, memory and low storage on devices. |
| Library | Android gallery persisted through update from debug to preview. Selection and preview exercised. | Verify destructive actions on a disposable device, large libraries, history and sharing recipients. |
| Reports | Single-photo and three-photo PDF actions opened Android's share sheet. Sharing was cancelled. Tests check escaping and per-photo sections. | Inspect print pagination for long addresses and large selections. |
| Ads | Disabled during device runs. Guard behavior tested. Sample app IDs supplied. | Live IDs, mediation, consent withdrawal, rewards and timing need dedicated test devices and publisher configuration. |
| Automation | 16 Jest checks in two suites. Native modules mocked in capture orchestration and report tests. | Physical-device QA remains a release requirement. |

## Known limits

- Static map location markers can be close to tile edges. Disk caches can be cleared by the OS. A network response arriving after capture does not update the saved photo. The current implementation does not queue retroactive address lookup.
- The camera stamp is an approximate live layout. JPEG text uses the actual image dimensions. A maximum-quality intermediate JPEG normalizes orientation before final encoding. The native Skia calls and base64 transfer can still block JS on very large images. A failed render keeps the original if available.
- Photo metadata uses a single MMKV index. Writes scale with library size. The HTML export holds scaled images in memory until PDF generation finishes. Profile both before large deployments. The app library is private storage, with no automatic Photos or MediaStore sync.
- Related screens and provider functions are grouped in shared modules. The source layout differs from the illustrative file-by-file specification. Native SDK inclusion and JS ad initialization are separate. The template includes sample app IDs and disables advertising. Legacy external storage, foreground service and advertising identifier permissions are removed during Android manifest merging.
- Configure licensed production data sources, an actual privacy URL, application identifiers and signing before distribution. The development APK uses the debug key. No Play or App Store upload has been performed.

## Build outputs

Android ARM64 local Release preview built and installed on the API 37 emulator. The test profile had simulated GPS and camera data. iOS Debug built and launched to onboarding on an iPhone 18 Pro simulator. This required adopting UIScene and correcting status bar configuration. A generic iOS Release build also succeeded with CODE_SIGNING_ALLOWED=NO. Its app bundle contains main.jsbundle. It cannot be installed as a signed IPA. No physical device was attached.

## Production hardening pass

- Added opt-in native reverse geocoding through Android Geocoder and iOS Core Location. The service uses a cache, timeouts and result validation. Old fixes do not initiate online lookups. The consent screen includes a link to the bundled privacy notice.
- Configured the release edition without native advertising modules or demo service URLs. Licensed map and weather endpoints have not been supplied. Those optional features remain available in development and configurable in release builds. Ads remain off. No end-user credentials are bundled.
- Added free-space checks, capped report selection, broader cleanup, ad-free platform autolinking, release signing tooling and certificate checks. The upload identity was newly generated for candidate testing. It has not been registered in a store.
- Updated the React Native CLI to 20.2.0. The production npm audit reported 19 moderate findings, no high or critical findings. The remaining trees involve glob and css-what. Avoid unreviewed breaking upgrades. TypeScript, ESLint error checks and all 21 tests passed, including new offline, geocoder and release defaults tests.
- The simulator build with bundle identifier com.gpsmapcamera opened onboarding. The unsigned iOS device Release build succeeded. The static policy in docs/privacy.html is intentionally local. Its public URL is blank. The release configuration check marks this for review.
- No GitHub push, public policy hosting, Play upload or App Store upload was performed during this pass. See RELEASE.md for remaining manual checks.

The release test on a fresh Android API 37 emulator with Wi-Fi and mobile data off uncovered a repeated permission prompt. The single-flight request now remembers a denial and checks system grants when the app resumes. Retesting showed one denial and an Enable GPS link. Capture without coordinates produced a local image labelled Location unavailable. Both the setting and permission handler are covered by automated checks. Android also attempts a direct satellite listener on failure of the normal location provider. This requires precise foreground permission.

Final candidate verification succeeded for the signed universal APK and AAB, including signer match, archive integrity, 64-bit ELF alignment, APK 16 KB zip alignment and permission checks. Each archive includes arm64-v8a, armeabi-v7a, x86 and x86_64. With the test emulator still offline, a simulated satellite fix reached the native fallback and the captured JPEG preview showed coordinates, accuracy and time. Android reported removal of the GPS registration when preview opened. The iOS unsigned Release was rebuilt after this change. Real sensor accuracy and live address resolution remain unverified.

## Interface refresh

The new visual system covers the launch screen, opt-in flow, dashboard, camera, permission and empty states, preview, gallery, history, stamps, editor, settings, advertising preferences and privacy. Three AI-generated travel photographs under assets are bundled locally for illustrative use. Template previews use example coordinates, not the current device position. The capture path uses the actual sensor readings available at shutter time.

Android and iOS debug screens were inspected. The updated signed Android APK installed on a 16 KB emulator. The camera captured a simulated GPS fix and displayed the stamped image. The gallery selection, report title, history, sample styles, editor controls, settings and policy were inspected. The refreshed APK and AAB passed signature and alignment checks. The unsigned iOS Release build succeeded. TypeScript, ESLint error checks and 21 tests passed. The ad-enabled UI was not exercised in the ad-free release. The screenshots use emulator camera scenes and simulated locations.

## Video and camera controls

Added local MP4 capture, optional microphone access, pause and resume, recording timer, continuous torch, pinch zoom, gallery thumbnails and playback. Updated local privacy wording and Android permission verification. The first implementation stored video coordinates separately. The video stamping update below supersedes that behavior.

Android API 37 emulator checks covered silent and sound recording, track presence, pause, resume, background finalization, playback, gallery and switching back to photo capture. TypeScript, lint and 23 tests passed. Validate torch output, real lens zoom, microphone quality and iPhone camera behavior on physical devices.

## Video stamping

The shared Skia renderer creates a transparent overlay using the selected photo template and start-time data. Android Media3 and iOS AVFoundation composite it into the exported MP4. Android emulator tests verified a decoded frame with map, address, coordinates, accuracy, date, time and weather, and confirmed the output retained an audio track. Production map and weather availability follows the same release settings as photos. Verify physical devices and long clips before distribution.
