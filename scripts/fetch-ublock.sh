#!/usr/bin/env bash
# Downloads the pinned uBlock Origin (upstream/UBLOCK), checks its SHA-256 and copies it into a packaged browser folder
# as distribution/extensions/<id>.xpi, where Firefox installs it on first run without any store call.
# Usage: scripts/fetch-ublock.sh <packaged-app-dir>
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP="${1:-}"
die() { echo "error: $*" >&2; exit 1; }
[ -n "$APP" ] && [ -d "$APP" ] || die "usage: fetch-ublock.sh <packaged-app-dir>"

get() { grep -E "^$1=" "$ROOT/upstream/UBLOCK" | head -n 1 | cut -d= -f2-; }
URL="$(get URL)"; SHA="$(get SHA256)"; ID="$(get ID)"
[ -n "$URL" ] && [ -n "$SHA" ] && [ -n "$ID" ] || die "upstream/UBLOCK is incomplete"

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
curl --fail --location --proto '=https' --tlsv1.2 --retry 3 --retry-delay 5 --output "$TMP/ub.xpi" "$URL"
if command -v sha256sum >/dev/null 2>&1; then GOT="$(sha256sum "$TMP/ub.xpi" | awk '{print $1}')"
else GOT="$(shasum -a 256 "$TMP/ub.xpi" | awk '{print $1}')"; fi
[ "$GOT" = "$SHA" ] || die "uBlock Origin checksum mismatch: got $GOT"

mkdir -p "$APP/distribution/extensions"
cp "$TMP/ub.xpi" "$APP/distribution/extensions/$ID.xpi"
echo "bundled uBlock Origin $(get VERSION) into $APP/distribution/extensions"
