#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
keydir="${HOME}/.config/GPSMapCamera/candidate"
if [[ ${1:-} == --create-local-key ]]; then
  umask 077
  mkdir -p "$(dirname "$keydir")"
  mkdir "$keydir" || { echo "Existing candidate directory will not be overwritten."; exit 1; }
  openssl rand -hex 32 > "$keydir/password"
  keytool -genkeypair -keystore "$keydir/upload.p12" -storetype PKCS12 -alias upload -keyalg RSA -keysize 3072 -validity 10000 -storepass:file "$keydir/password" -dname "CN=GPS Map Camera Upload"
  keytool -exportcert -rfc -keystore "$keydir/upload.p12" -alias upload -storepass:file "$keydir/password" -file "$keydir/upload.pem"
  exit
fi
if [[ ${1:-} == --candidate ]]; then
  export ORG_GRADLE_PROJECT_GPS_STORE_FILE="$keydir/upload.p12"
  export ORG_GRADLE_PROJECT_GPS_KEY_ALIAS=upload
  export ORG_GRADLE_PROJECT_GPS_STORE_PASSWORD="$(cat "$keydir/password")"
  export ORG_GRADLE_PROJECT_GPS_KEY_PASSWORD="$ORG_GRADLE_PROJECT_GPS_STORE_PASSWORD"
fi
cd android
./gradlew :app:bundleRelease :app:assembleRelease -PrequireUploadKey --max-workers=4
cd ..
mkdir -p dist
cp android/app/build/outputs/bundle/release/app-release.aab dist/GPSMapCamera.aab
cp android/app/build/outputs/apk/release/app-release.apk dist/GPSMapCamera.apk
"${ANDROID_HOME:?}/build-tools/36.0.0/apksigner" verify dist/GPSMapCamera.apk
jarsigner -verify dist/GPSMapCamera.aab | grep 'jar verified'
