#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
export MACOSX_DEPLOYMENT_TARGET=13.0
export CGO_CFLAGS="-mmacosx-version-min=13.0 ${CGO_CFLAGS:-}"
export CGO_LDFLAGS="-mmacosx-version-min=13.0 ${CGO_LDFLAGS:-}"
app="build/OS Pulse Avatar.app"
contents="$app/Contents"
mkdir -p "$contents"/{MacOS,Resources} build/AppIcon.iconset
swift=(swiftc -module-cache-path build/modules -target "$(uname -m)-apple-macos13.0")
go build -mod=readonly -trimpath -buildvcs=false -tags menubar -buildmode=c-archive -o build/pulse.a .
"${swift[@]}" -O -module-name OSPulse -import-objc-header build/pulse.h macos/*.swift build/pulse.a -o "$contents/MacOS/os-pulse-avatar"
# Drop linker debug records containing local object paths before signing.
strip -S "$contents/MacOS/os-pulse-avatar"
icon="$contents/Resources/AppIcon.icns"
if [[ ! -f "$icon" || macos/MikoIcon.swift -nt "$icon" || macos/tools/main.swift -nt "$icon" ]]; then
  "${swift[@]}" macos/MikoIcon.swift macos/tools/main.swift -o build/render-icon
  build/render-icon build/AppIcon.iconset
  iconutil -c icns build/AppIcon.iconset -o "$contents/Resources/AppIcon.icns"
fi
cp macos/Info.plist "$contents/"
cp macos/panel.{html,js,css} web/{avatar.js,mesh.js,mesh-adapter.js,motion.js,miko.mavatar,MIKO_ASSET_TERMS.md,LICENSE-mesh.txt} "$contents/Resources/"
bash scripts/notices.sh -tags menubar > "$contents/Resources/THIRD_PARTY.txt"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
echo "$app"
