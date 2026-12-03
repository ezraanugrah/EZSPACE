#!/bin/bash
set -euo pipefail

cd "$(dirname "$0")/../.."
workspace_dir="$PWD"
electron_bin="$(node -p 'require("electron")')"
electron_bundle="$(cd "$(dirname "$electron_bin")/../.." && pwd)"
case "$(uname -m)" in
  x86_64) arch='x64'; binary_arch='x86_64' ;;
  arm64) arch='arm64'; binary_arch='arm64' ;;
  *) echo 'Arsitektur macOS ini belum didukung.' >&2; exit 1 ;;
esac
if ! /usr/bin/lipo "$electron_bin" -verify_arch "$binary_arch"; then
  echo "Binary Electron harus mendukung $binary_arch." >&2
  exit 1
fi

stage="$(/usr/bin/mktemp -d "${TMPDIR:-/tmp}/ezspace-dmg.XXXXXXXX")"
trap '/bin/rm -rf "$stage"' EXIT
mkdir "$stage/image"
bundle="$stage/image/EZSPACE.app"
/usr/bin/ditto "$electron_bundle" "$bundle"
plist="$bundle/Contents/Info.plist"
version="$(node -p 'require("./package.json").version')"
/usr/libexec/PlistBuddy -c 'Set :CFBundleIdentifier com.ezspace.web' "$plist"
/usr/libexec/PlistBuddy -c 'Set :CFBundleName EZSPACE' "$plist"
if /usr/libexec/PlistBuddy -c 'Print :CFBundleDisplayName' "$plist" >/dev/null 2>&1; then
  /usr/libexec/PlistBuddy -c 'Set :CFBundleDisplayName EZSPACE' "$plist"
else
  /usr/libexec/PlistBuddy -c 'Add :CFBundleDisplayName string EZSPACE' "$plist"
fi
/usr/libexec/PlistBuddy -c "Set :CFBundleShortVersionString $version" "$plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleVersion $version" "$plist"

resources="$bundle/Contents/Resources"
mkdir "$resources/app"
cp packaging/macos/{main,gmail,preload,services}.cjs "$resources/app/"
node -e 'const fs = require("node:fs"); const manifest = { name: "ezspace-web", productName: "EZSPACE", version: process.argv[2], main: "main.cjs" }; fs.writeFileSync(process.argv[1], JSON.stringify(manifest))' "$resources/app/package.json" "$version"
/usr/bin/codesign --force --deep --sign - "$bundle"
/usr/bin/codesign --verify --deep --strict "$bundle"
ln -s /Applications "$stage/image/Applications"

/usr/bin/hdiutil create -quiet -volname EZSPACE -srcfolder "$stage/image" -format UDZO "$stage/EZSPACE.dmg"
/usr/bin/hdiutil verify "$stage/EZSPACE.dmg"
output="$workspace_dir/EZSPACE-macOS-$arch.dmg"
mv "$stage/EZSPACE.dmg" "$output"
printf '%s\n' "$output"
