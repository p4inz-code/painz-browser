/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Painz's built-in themes: the eight palettes of the design. The manifests are generated at build time from the
// prototype's palettes by scripts/make-themes.py. patches/0003 adds this list to Firefox's built-in theme map.

const KEYS = ["painz", "paper", "mocha", "gruv", "nord", "tokyo", "terminal", "contrast", "contrastlight"];

export const PainzThemes = KEYS.map(key => [
  `painz-${key}@themes.p4inz.org`,
  { version: "1.0.0", path: `resource://builtin-themes/painz-${key}/` },
]);

export const PAINZ_DEFAULT_THEME = "painz-painz@themes.p4inz.org";
