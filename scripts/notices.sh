#!/bin/bash
# Use the same GOOS, GOARCH, CGO_ENABLED and build tags as the executable.
set -euo pipefail
cd "$(dirname "$0")/.."

notices() {
  local name=$1 dir=$2 file
  if [[ -z "$dir" || ! -s "$dir/LICENSE" ]]; then
    printf 'Missing LICENSE for %s\n' "$name" >&2
    exit 1
  fi
  printf '%s\n' "$name"
  cat "$dir/LICENSE"
  for file in NOTICE NOTICE.txt PATENTS; do
    if [[ -s "$dir/$file" ]]; then
      printf '\n%s\n' "$file"
      cat "$dir/$file"
    fi
  done
  printf '\n\n'
}

notices "Go toolchain ($(go env GOVERSION))" "$(go env GOROOT)"
# Only emit module paths and versions. Cache paths stay local.
go list -mod=readonly -deps "$@" -f '{{with .Module}}{{if not .Main}}{{.Path}}{{"\t"}}{{.Version}}{{"\t"}}{{.Dir}}{{end}}{{end}}' . |
  LC_ALL=C sort -u |
  while IFS=$'\t' read -r module version dir; do
    notices "$module $version" "$dir"
  done

printf 'Mesh Avatar\n'
cat web/LICENSE-mesh.txt
printf '\n'
sed -n '1,/^\*\//p' web/mesh.js
