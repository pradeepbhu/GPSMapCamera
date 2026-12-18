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
