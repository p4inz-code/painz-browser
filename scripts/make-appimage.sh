#!/usr/bin/env bash
# Wraps a packaged Linux Painz folder into an AppImage (milestone 4.4).
# Usage: scripts/make-appimage.sh <packaged-app-dir> <output-dir> <version>
# appimagetool is pinned by version and SHA-256 (upstream/APPIMAGETOOL).
# The AppImage is unsigned (decision 48). Its SHA-256 is written next to it.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP="${1:-}"; OUT="${2:-}"; VERSION="${3:-}"
die() { echo "error: $*" >&2; exit 1; }
[ -n "$APP" ] && [ -d "$APP" ] && [ -n "$OUT" ] && [ -n "$VERSION" ] || die "usage: make-appimage.sh <app-dir> <out-dir> <version>"

get() { grep -E "^$1=" "$ROOT/upstream/APPIMAGETOOL" | head -n 1 | cut -d= -f2-; }
URL="$(get URL)"; SHA="$(get SHA256)"
[ -n "$URL" ] && [ -n "$SHA" ] || die "upstream/APPIMAGETOOL is incomplete"

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
curl --fail --location --proto '=https' --tlsv1.2 --retry 3 --output "$TMP/appimagetool" "$URL"
GOT="$(sha256sum "$TMP/appimagetool" | awk '{print $1}')"
[ "$GOT" = "$SHA" ] || die "appimagetool checksum mismatch: got $GOT"
chmod +x "$TMP/appimagetool"

AD="$TMP/Painz.AppDir"
mkdir -p "$AD/usr/lib"
cp -r "$APP" "$AD/usr/lib/painz"

BIN=firefox; [ -x "$APP/painz" ] && BIN=painz
cat > "$AD/AppRun" <<RUN
#!/bin/sh
HERE="\$(dirname "\$(readlink -f "\$0")")"
exec "\$HERE/usr/lib/painz/$BIN" "\$@"
RUN
chmod +x "$AD/AppRun"

cat > "$AD/painz.desktop" <<DESK
[Desktop Entry]
Type=Application
Name=Painz Browser
Comment=A private, accessible browser built on Firefox
Exec=$BIN %u
Icon=painz
Categories=Network;WebBrowser;
MimeType=text/html;x-scheme-handler/http;x-scheme-handler/https;
StartupWMClass=Painz
DESK

ICON="$ROOT/ui/branding/painz/default256.png"
[ -f "$ICON" ] || die "missing $ICON"
cp "$ICON" "$AD/painz.png"

mkdir -p "$OUT"
FILE="painz-browser-${VERSION}-linux-x86_64.AppImage"
# --appimage-extract-and-run lets the tool run on runners without FUSE.
ARCH=x86_64 "$TMP/appimagetool" --appimage-extract-and-run "$AD" "$OUT/$FILE"
(cd "$OUT" && sha256sum "$FILE" > "$FILE.sha256")
ls -lh "$OUT"
