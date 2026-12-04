#!/usr/bin/env bash
# Copies Painz's privacy layer (config/) into a packaged browser folder.
# Usage: scripts/overlay-config.sh <packaged-app-dir>
#   Linux example: the unpacked "firefox" folder produced by ./mach package.
#
# This runs AFTER packaging on purpose: it does not depend on how Firefox's build wires
# distribution files, so it survives upstream changes. The final archive is made from the result.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP="${1:-}"

die() { echo "error: $*" >&2; exit 1; }

[ -n "$APP" ] && [ -d "$APP" ] || die "usage: overlay-config.sh <packaged-app-dir>"
[ -f "$ROOT/config/distribution/policies.json" ] || die "missing config/distribution/policies.json"

# Fail early on broken JSON rather than shipping a browser that ignores its policies.
python3 -m json.tool "$ROOT/config/distribution/policies.json" >/dev/null 2>&1 \
  || python -m json.tool "$ROOT/config/distribution/policies.json" >/dev/null \
  || die "config/distribution/policies.json is not valid JSON"

mkdir -p "$APP/distribution" "$APP/defaults/pref"
cp "$ROOT/config/distribution/policies.json" "$APP/distribution/policies.json"
cp "$ROOT/config/defaults/pref/autoconfig.js" "$APP/defaults/pref/autoconfig.js"
cp "$ROOT/config/painz.cfg" "$APP/painz.cfg"
echo "overlaid config onto $APP"
bash "$ROOT/scripts/fetch-ublock.sh" "$APP"
bash "$ROOT/scripts/fetch-tor.sh" "$APP"
