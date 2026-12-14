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
lipo "$app/Contents/MacOS/$bin" -verify_arch arm64 x86_64
codesign --verify --deep --strict --verbose=2 "$app"
codesign -dv --verbose=4 "$app" 2>&1 | grep 'Signature=adhoc'
codesign --force --sign - --timestamp=none "$dmg"
codesign --verify --strict --verbose=2 "$dmg"
hdiutil verify "$dmg"
mount=$(mktemp -d)
cleanup() {
  if [[ -n "${game_pid:-}" ]]; then kill "$game_pid" 2>/dev/null || true; fi
  hdiutil detach "$mount" >/dev/null 2>&1 || true
  rmdir "$mount" 2>/dev/null || true
}
trap cleanup EXIT
hdiutil attach -nobrowse -readonly -mountpoint "$mount" "$dmg"
installed="$mount/$(basename "$app")"
codesign --verify --deep --strict --verbose=2 "$installed"
cmp "$app/Contents/MacOS/$bin" "$installed/Contents/MacOS/$bin"
if [[ "${GITHUB_ACTIONS:-}" == true ]]; then
  "$installed/Contents/MacOS/$bin" &
  game_pid=$!
  swift desktop/check-macos.swift "$game_pid"
  kill "$game_pid"
  wait "$game_pid" || true
  unset game_pid
fi
mkdir -p "$out"
ditto -c -k --sequesterRsrc --keepParent "$app" "$out/AlisaDiaries-macOS-Universal.app.zip"
cp "$dmg" "$out/AlisaDiaries-macOS-Universal.dmg"
cd "$out"
shasum -a 256 *.zip *.dmg > SHA256SUMS.txt
shasum -a 256 -c SHA256SUMS.txt
