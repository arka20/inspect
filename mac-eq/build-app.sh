#!/bin/bash
# Builds "Bass Tamer.app" into ./build. Needs Xcode or the Command Line Tools (xcode-select --install).
set -euo pipefail
cd "$(dirname "$0")"

swift build -c release

APP="build/Bass Tamer.app"
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp .build/release/BassTamer "$APP/Contents/MacOS/BassTamer"

cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleName</key><string>Bass Tamer</string>
    <key>CFBundleDisplayName</key><string>Bass Tamer</string>
    <key>CFBundleIdentifier</key><string>local.basstamer</string>
    <key>CFBundleExecutable</key><string>BassTamer</string>
    <key>CFBundlePackageType</key><string>APPL</string>
    <key>CFBundleVersion</key><string>1</string>
    <key>CFBundleShortVersionString</key><string>1.0</string>
    <key>LSMinimumSystemVersion</key><string>13.0</string>
    <key>NSPrincipalClass</key><string>NSApplication</string>
    <key>NSHighResolutionCapable</key><true/>
    <key>NSMicrophoneUsageDescription</key>
    <string>Bass Tamer reads your Mac's audio from the BlackHole device so it can equalize it before it reaches your speakers. Nothing is recorded or sent anywhere.</string>
</dict>
</plist>
PLIST

codesign --force --sign - "$APP"
echo
echo "Built: $(pwd)/$APP"
echo "Run it with:  open \"$APP\"   (or drag it into /Applications)"
