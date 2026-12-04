#!/usr/bin/env bash
# Downloads the pinned Tor expert bundle (upstream/TOR), checks its SHA-256 and places it in a packaged browser folder as
# <app>/tor/ (the tor program, its pluggable transports and <app>/tor/data/ for the geoip files).
# Usage: scripts/fetch-tor.sh <packaged-app-dir> [linux_x86_64|windows_x86_64]   (platform is detected if omitted)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP="${1:-}"; PLAT="${2:-}"
die() { echo "error: $*" >&2; exit 1; }
[ -n "$APP" ] && [ -d "$APP" ] || die "usage: fetch-tor.sh <packaged-app-dir> [platform]"
if [ -z "$PLAT" ]; then
  case "$(uname -s)" in
    Linux*) PLAT=linux_x86_64 ;;
    MINGW*|MSYS*|CYGWIN*) PLAT=windows_x86_64 ;;
    *) die "no Tor bundle for $(uname -s)" ;;
  esac
fi

get() { grep -E "^$1=" "$ROOT/upstream/TOR" | head -n 1 | cut -d= -f2-; }
URL="$(get "URL_$PLAT")"; SHA="$(get "SHA256_$PLAT")"
[ -n "$URL" ] && [ -n "$SHA" ] || die "upstream/TOR has no entry for $PLAT"

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
curl --fail --location --proto '=https' --tlsv1.2 --retry 3 --retry-delay 5 --output "$TMP/tor.tgz" "$URL"
GOT="$(sha256sum "$TMP/tor.tgz" | awk '{print $1}')"
[ "$GOT" = "$SHA" ] || die "Tor bundle checksum mismatch: got $GOT"

mkdir -p "$TMP/x"
tar -xzf "$TMP/tor.tgz" -C "$TMP/x"
[ -d "$TMP/x/tor" ] || die "the bundle has no tor/ folder"
mkdir -p "$APP/tor"
cp -R "$TMP/x/tor/." "$APP/tor/"
[ -d "$TMP/x/data" ] && { mkdir -p "$APP/tor/data"; cp -R "$TMP/x/data/." "$APP/tor/data/"; }
echo "bundled Tor $(get VERSION) ($PLAT) into $APP/tor"
