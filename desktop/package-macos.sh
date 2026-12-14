#!/bin/bash
set -euo pipefail
out="$PWD/dist/macos"
bundle="$PWD/src-tauri/target/universal-apple-darwin/release/bundle"
apps=("$bundle"/macos/*.app)
images=("$bundle"/dmg/*.dmg)
app="${apps[0]}"
dmg="${images[0]}"
bin=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$app/Contents/Info.plist")
min=$(/usr/libexec/PlistBuddy -c 'Print :LSMinimumSystemVersion' "$app/Contents/Info.plist")
test "$min" = '12.0'
lipo -info "$app/Contents/MacOS/$bin"
lipo -verify_arch arm64 x86_64 "$app/Contents/MacOS/$bin"
codesign --verify --deep --strict --verbose=2 "$app"
codesign -dv --verbose=4 "$app" 2>&1 | grep 'Signature=adhoc'
hdiutil verify "$dmg"
codesign --force --sign - --timestamp=none "$dmg"
codesign --verify --strict --verbose=2 "$dmg"
mkdir -p "$out"
ditto -c -k --sequesterRsrc --keepParent "$app" "$out/AlisaDiaries-macOS-Universal.app.zip"
cp "$dmg" "$out/AlisaDiaries-macOS-Universal.dmg"
cd "$out"
shasum -a 256 *.zip *.dmg > SHA256SUMS.txt
shasum -a 256 -c SHA256SUMS.txt
