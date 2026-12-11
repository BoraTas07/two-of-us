#!/usr/bin/env bash
# Android uygulamasını (Trusted Web Activity + ana ekran widget'ı) derler ve sitenin public klasörüne kopyalar.
# Gerekenler: JDK 17+, Gradle 8.13+, Android SDK (platforms;android-36, build-tools;36.0.0)
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:-/opt/android-sdk}"
echo "sdk.dir=$SDK" > local.properties
gradle --no-daemon -q assembleRelease bundleRelease
cp app/build/outputs/apk/release/app-release.apk ../public/two-of-us.apk
# Eski bağlantılar da çalışsın
cp app/build/outputs/apk/release/app-release.apk ../public/two-of-us-widget.apk
# Play Store'a yüklenecek paket (sitede yayınlanmaz)
mkdir -p ../dist && cp app/build/outputs/bundle/release/app-release.aab ../dist/two-of-us.aab
echo "AAB: dist/two-of-us.aab"
echo "APK: public/two-of-us.apk ($(du -h ../public/two-of-us.apk | cut -f1))"
