#!/bin/bash
# android/build.sh <keystore> <output.apk>   (पासवर्ड: KEYPASS)
# चाहिए: apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java
# हर नए वर्शन में AndroidManifest.xml का versionCode बढ़ाएँ और वही keystore लें, वरना पुराने पर इंस्टॉल नहीं होगा।
set -euo pipefail
key=$(realpath "$1"); out=$(realpath -m "$2"); cd "$(dirname "$0")"; t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
jar=/usr/lib/android-sdk/platforms/android-23/android.jar
grep -q "versionName=\"$(sed -n "s/^const VERSION = .\(.*\).;$/\1/p" ../Index.html)\"" AndroidManifest.xml || { echo "error: Index.html और AndroidManifest.xml का वर्शन अलग है"; exit 1; }
mkdir -p "$t/assets" "$t/cls"; node page.js "$t/assets/index.html"
javac -nowarn --release 8 -encoding UTF-8 -cp $jar -d "$t/cls" src/app/labour/*.java
dalvik-exchange --dex --min-sdk-version=24 --output="$t/classes.dex" "$t/cls"
aapt package -f -M AndroidManifest.xml -S res -A "$t/assets" -I $jar -F "$t/a.apk"
(cd "$t" && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 "$t/a.apk" "$t/b.apk"
apksigner sign --ks "$key" --ks-pass env:KEYPASS --min-sdk-version 24 --out "$out" "$t/b.apk"
apksigner verify --min-sdk-version 24 --verbose "$out" | head -5
