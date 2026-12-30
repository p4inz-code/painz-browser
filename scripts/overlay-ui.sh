#!/usr/bin/env bash
# Copies Painz's own files (ui/) into the unpacked Firefox source, BEFORE building.
#   ui/painz/            ->  <src>/browser/components/painz/
#   ui/branding/painz/   ->  <src>/browser/branding/painz/
# New files only: Mozilla's own files are changed through patches/ (see patches/README.md).
# Usage: scripts/overlay-ui.sh   (uses $PAINZ_WORK, default ./work, like the other scripts)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="${PAINZ_WORK:-$ROOT/work}"
SRC="$WORK/src"

die() { echo "error: $*" >&2; exit 1; }
[ -f "$SRC/mach" ] || die "no Firefox source at $SRC. Run scripts/fetch-source.sh first."

copy_dir() { # <from> <to>
  local from="$1" to="$2"
  [ -d "$from" ] || { echo "skip: $from does not exist"; return 0; }
  rm -rf "$to"
  mkdir -p "$to"
  cp -R "$from"/. "$to"/
  echo "copied ${from#$ROOT/} -> ${to#$SRC/}  ($(find "$to" -type f | wc -l) files)"
}

copy_dir "$ROOT/ui/painz"          "$SRC/browser/components/painz"

# The setup window is the design prototype, turned into the real window by a script (and its jar.mn is written there too).
python3 "$ROOT/scripts/make-setup-page.py" "$SRC/browser/components/painz/content"

# The palettes as a module for the live theme engine, generated from the design so the two cannot drift.
python3 "$ROOT/scripts/make-themes.py" "$(mktemp -d)" "$SRC/browser/components/painz/PainzPresets.sys.mjs"

# The chrome stylesheet is registered by patches/0001. The file itself is new, so it is copied here.
if [ -f "$ROOT/ui/chrome/painz.css" ]; then
  cp "$ROOT/ui/chrome/painz.css" "$SRC/browser/themes/shared/painz.css"
  echo "copied ui/chrome/painz.css -> browser/themes/shared/painz.css"
fi
if [ -f "$ROOT/ui/chrome/painz-preferences.css" ]; then
  cp "$ROOT/ui/chrome/painz-preferences.css" "$SRC/browser/themes/shared/painz-preferences.css"
fi

# Mozilla's "Kit" fox mascot appears in dialogs and promos. Painz has its own mark, so those files are replaced with it.
for f in "$SRC"/toolkit/themes/shared/illustrations/kit-*.svg; do
  [ -f "$f" ] && cp "$ROOT/design/prototype/assets/logo.svg" "$f"
done
echo "illustrations: replaced Mozilla's Kit mascot files with the Painz mark"

# Painz icons replace Mozilla's files of the same name. A name that does not exist upstream stops the run, so a Firefox
# update that renames an icon is caught here and not silently ignored.
if [ -d "$ROOT/ui/chrome/icons" ]; then
  for f in "$ROOT"/ui/chrome/icons/*.svg; do
    target="$SRC/browser/themes/shared/icons/$(basename "$f")"
    case "$(basename "$f")" in painz-*) cp "$f" "$target"; continue ;; esac   # Painz's own new icons
    [ -f "$target" ] || die "icon $(basename "$f") does not exist in Firefox $(tr -d '[:space:]' < "$ROOT/upstream/VERSION")"
    cp "$f" "$target"
  done
  echo "icons: replaced $(ls "$ROOT"/ui/chrome/icons/*.svg | wc -l) Mozilla icons"
fi

# Branding: start from Mozilla's own "unofficial" template (so every file the build expects exists),
# then lay our files on top. Names, icons and the about page come from ui/branding/painz.
if [ -d "$ROOT/ui/branding/painz" ]; then
  [ -d "$SRC/browser/branding/unofficial" ] || die "template browser/branding/unofficial is missing"
  rm -rf "$SRC/browser/branding/painz"
  cp -R "$SRC/browser/branding/unofficial" "$SRC/browser/branding/painz"
  cp -R "$ROOT/ui/branding/painz"/. "$SRC/browser/branding/painz"/
  echo "branding: template + $(find "$ROOT/ui/branding/painz" -type f | wc -l) Painz files -> browser/branding/painz"
  # The product names must not say Nightly or Mozilla (comments in Mozilla's files may mention them).
  if cat "$SRC/browser/branding/painz/configure.sh" "$SRC/browser/branding/painz/locales/en-US/"* | grep -v '^[[:space:]]*#' | grep -Eq 'Nightly|Mozilla Developer'; then
    die "branding still carries a Nightly/Mozilla product name"
  fi
fi
# A second run on the same tree finds the names already changed, so this happens once.
if [ ! -f "$SRC/.painz-brand-text" ]; then
  python3 "$ROOT/scripts/brand-text.py" "$SRC"
  python3 "$ROOT/scripts/brand-art.py" "$SRC"
  touch "$SRC/.painz-brand-text"
fi
touch "$SRC/.painz-ui"
echo "ui overlay done"
