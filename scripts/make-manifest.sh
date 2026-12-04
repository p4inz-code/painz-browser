#!/usr/bin/env bash
# Writes painz-files.sha256 into a packaged browser folder: "<sha256>  <relative path>" for every file.
# Setup reads this list to check the payload before it copies anything, and Doctor reads it later.
# Usage: scripts/make-manifest.sh <packaged-app-dir>
set -euo pipefail
APP="${1:-}"
[ -n "$APP" ] && [ -d "$APP" ] || { echo "usage: make-manifest.sh <packaged-app-dir>" >&2; exit 1; }
cd "$APP"
rm -f painz-files.sha256 painz-install.json
find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sed 's#  \./#  #' > ../painz-files.sha256.tmp
mv ../painz-files.sha256.tmp painz-files.sha256
echo "manifest: $(wc -l < painz-files.sha256) files listed"
