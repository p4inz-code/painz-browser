#!/usr/bin/env bash
# Applies patches/series, in order, to the unpacked Firefox source in $PAINZ_WORK/src.
# Every patch is tried with --dry-run first, so a patch that does not fit stops the run
# before it changes anything. Run scripts/fetch-source.sh first (it unpacks a fresh tree).
# Needs: bash, patch.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="${PAINZ_WORK:-$ROOT/work}"
SRC="$WORK/src"
SERIES="$ROOT/patches/series"

die() { echo "error: $*" >&2; exit 1; }

[ -f "$SRC/mach" ] || die "no Firefox source at $SRC. Run scripts/fetch-source.sh first."
[ -f "$SERIES" ]   || die "missing $SERIES"
command -v patch >/dev/null 2>&1 || die "'patch' is not installed"

[ ! -f "$SRC/.painz-patched" ] || die "patches were already applied to $SRC. Run scripts/fetch-source.sh to start from a fresh tree."

count=0
while IFS= read -r raw || [ -n "$raw" ]; do
  name="$(printf '%s' "$raw" | sed 's/#.*//; s/^[[:space:]]*//; s/[[:space:]]*$//')"
  [ -n "$name" ] || continue
  file="$ROOT/patches/$name"
  [ -f "$file" ] || die "patches/series lists '$name' but the file does not exist"

  echo "patch: $name"
  if ! patch -p1 --forward --dry-run --no-backup-if-mismatch -d "$SRC" -i "$file" >/dev/null; then
    echo "--- $name does not apply cleanly to $(tr -d '[:space:]' < "$ROOT/upstream/VERSION"):" >&2
    patch -p1 --forward --dry-run --no-backup-if-mismatch -d "$SRC" -i "$file" >&2 || true
    die "stopping. Fix or rebase $name."
  fi
  patch -p1 --forward --no-backup-if-mismatch -d "$SRC" -i "$file" >/dev/null
  count=$((count + 1))
done < "$SERIES"

touch "$SRC/.painz-patched"
echo "applied $count patch(es) to $SRC"
