# Patches

Changes to the Firefox source, applied in the order listed in [`series`](series).

## Rules
- Prefer a pref or policy in `config/`. Use a patch only when a pref cannot do it.
- One patch, one purpose. Start each file with a short header: what it changes and why.
- Make patches with `git diff` (or `git format-patch`) against the **exact** source in `upstream/VERSION`, with `-p1` paths (`a/...` and `b/...`).
- A patch that does not apply cleanly fails CI. Fixing it is part of every ESR update.

## Update to a new Firefox ESR
1. Put the new version in `upstream/VERSION`.
2. Get its checksum from `https://archive.mozilla.org/pub/firefox/releases/<version>/SHA256SUMS` and put the `source/firefox-<version>.source.tar.xz` line in `upstream/SHA256`.
3. Run `scripts/fetch-source.sh` then `scripts/apply-patches.sh` and rebase any patch that fails.
4. Build, run the privacy and accessibility checks, release.
