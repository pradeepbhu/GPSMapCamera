#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p dist
out=dist/GPSMapCamera-source.zip
rm -f "$out"
zip -qr "$out" App.tsx index.js *.config.js *.json *.md .bundle/config .eslintrc.js .gitignore .prettierrc.js .watchmanconfig Gemfile assets docs config src scripts __tests__ android/app/src android/app/build.gradle android/app/proguard-rules.pro android/app/debug.keystore android/gradle android/gradlew android/gradlew.bat android/*.gradle android/gradle.properties ios/GPSMapCamera ios/GPSMapCamera.xcodeproj ios/GPSMapCamera.xcworkspace ios/Podfile ios/Podfile.lock ios/.xcode.env -x '*xcuserdata*' '*.DS_Store' '*.xcuserstate'
unzip -tq "$out"
