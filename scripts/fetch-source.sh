#!/usr/bin/env bash
# Downloads the Firefox ESR source named in upstream/VERSION, checks its SHA-256 against
# upstream/SHA256, and unpacks it into $PAINZ_WORK/src (default: ./work/src).
# It always unpacks a fresh copy so patches are never applied twice.
# Needs: bash, curl, tar with xz support, sha256sum or shasum.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="${PAINZ_WORK:-$ROOT/work}"
VERSION="$(tr -d '[:space:]' < "$ROOT/upstream/VERSION")"
EXPECTED="$(awk 'NR==1 {print $1}' "$ROOT/upstream/SHA256")"
FILE="firefox-$VERSION.source.tar.xz"
URL="https://archive.mozilla.org/pub/firefox/releases/$VERSION/source/$FILE"

die() { echo "error: $*" >&2; exit 1; }

sha256_of() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then shasum -a 256 "$1" | awk '{print $1}'
  else die "need sha256sum or shasum"; fi
}

[ -n "$VERSION" ]  || die "upstream/VERSION is empty"
[ -n "$EXPECTED" ] || die "upstream/SHA256 is empty"

mkdir -p "$WORK/dl"
TARBALL="$WORK/dl/$FILE"

if [ -f "$TARBALL" ]; then
  echo "found $TARBALL, checking it"
else
  echo "downloading $URL"
  curl --fail --location --proto '=https' --tlsv1.2 --retry 3 --retry-delay 5 \
       --output "$TARBALL.part" "$URL"
  mv "$TARBALL.part" "$TARBALL"
fi

GOT="$(sha256_of "$TARBALL")"
if [ "$GOT" != "$EXPECTED" ]; then
  rm -f "$TARBALL"
  die "SHA-256 mismatch for $FILE
  expected $EXPECTED
  got      $GOT
The bad download was deleted. If Mozilla re-issued this release, check upstream/SHA256 by hand."
fi
echo "SHA-256 OK ($FILE)"

echo "unpacking into $WORK/src"
rm -rf "$WORK/src"
mkdir -p "$WORK/src"
tar -xJf "$TARBALL" -C "$WORK/src" --strip-components=1
[ -f "$WORK/src/mach" ] || die "unpacked source has no 'mach' file, wrong tarball?"
echo "done: $WORK/src"
