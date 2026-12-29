#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
mobile_version=$(node "$root/scripts/release-version.cjs" mobile)
if [[ ! "$mobile_version" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    printf 'Invalid Mobile release tag: %s\n' "$mobile_version" >&2
    exit 1
fi
mobile_repo=${FEDERAIDE_MOBILE_SOURCE_REPO:-"$root/../FederaideMobile"}
upstream_repo=${FEDLITE_SOURCE_REPO:-"$root/../federaide"}
temporary=$(mktemp -d)
trap 'rm -rf "$temporary"' EXIT

mkdir -p "$temporary/mobile"
git -C "$mobile_repo" archive "refs/tags/$mobile_version^{commit}" | tar -xf - -C "$temporary/mobile"
mobile="$temporary/mobile"
version=$(node "$root/scripts/release-version.cjs" core)
[[ "$version" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]
if [[ "${1:-}" != "--engine-only" ]]; then
    node "$root/scripts/release-version.cjs" --sync
    renderer=${FEDERAIDE_RENDERER_BUNDLE:-"$temporary/renderer.js"}
    if [[ -z "${FEDERAIDE_RENDERER_BUNDLE:-}" ]]; then
        cd "$root"
        bash "$mobile/scripts/bundle-chat-renderer.sh" "$renderer"
    fi
    node "$root/scripts/stage-shared-ui.cjs" "$mobile" "$root/desktop-ui" "$renderer"
fi

if [[ "${1:-}" != "--ui-only" ]]; then
    mkdir -p "$temporary/fedlite"
    git -C "$upstream_repo" archive "refs/tags/$version^{commit}" | tar -xf - -C "$temporary/fedlite"
    mkdir "$temporary/fedlite/cmd/desktop-bridge"
    cp "$mobile"/bridge/*.go "$mobile/bridge/theme-palettes.json" "$temporary/fedlite/cmd/desktop-bridge/"
    mkdir -p "$root/resources/engine"
    cd "$temporary/fedlite"
    for architecture in ${FEDERAIDE_LINUX_ARCHES:-amd64 arm64}; do
        case "$architecture" in amd64|arm64) ;; *) exit 2 ;; esac
        GOOS=linux GOARCH="$architecture" CGO_ENABLED=0 GOWORK=off go build \
            -buildvcs=false -mod=mod -trimpath -ldflags="-s -w -X main.mobileFedliteRelease=$version" \
            -o "$root/resources/engine/fedlite-linux-$architecture" ./cmd/desktop-bridge
    done
fi
