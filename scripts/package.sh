#!/bin/bash
# Build self-contained web apps with their notices, including a native CLI on macOS.
set -euo pipefail
cd "$(dirname "$0")/.."
out=build/packages
mkdir -p "$out"
systems=(linux windows)
docs=(docs/demo.gif docs/dashboard.png docs/{muse,muse-setup,guide,sharing}{,.ja}.md)
if [[ $(go env GOHOSTOS) == darwin ]]; then systems+=(darwin); fi
for os in "${systems[@]}"; do
  arches=(amd64 arm64)
  cgo=0
  if [[ $os == darwin ]]; then
    arches=("$(go env GOHOSTARCH)")
    cgo=1
  fi
  for arch in "${arches[@]}"; do
    name="os-pulse-avatar-$os-$arch"
    folder="$out/$name"
    program=os-pulse-avatar
    if [[ $os == windows ]]; then program+=.exe; fi
    mkdir -p "$folder/docs"
    (
      export GOOS="$os" GOARCH="$arch" CGO_ENABLED="$cgo"
      go build -mod=readonly -trimpath -buildvcs=false -o "$folder/$program" .
      bash scripts/notices.sh > "$folder/THIRD_PARTY.txt"
    )
    cp LICENSE README.md README.ja.md web/MIKO_ASSET_TERMS.md "$folder/"
    cp "${docs[@]}" "$folder/docs/"
    (
      cd "$folder"
      zip -qX - "$program" LICENSE THIRD_PARTY.txt README.md README.ja.md MIKO_ASSET_TERMS.md \
        "${docs[@]}" > "../$name.zip"
    )
    echo "$out/$name.zip"
  done
done
