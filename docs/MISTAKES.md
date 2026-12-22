# Mistakes and the checks that stop them

Written for Painz Browser on Firefox ESR 153.9.0, 2026-12-22. Read this before starting work (`P4INZ_RULES.md`, rule 16). Each entry says what happened, why, and the check that now catches it.

## A Firefox module moved and the toolbar buttons vanished

What happened: on the first real browser test run (Linux build 47971957778) the Burn, protection, settings and workspaces buttons and the first-run page did not appear.

Why: `CustomizableUI` lives at `moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs` in this Firefox. Our code imported the old `resource:///modules/` address, which no longer exists. Reading code did not show it. Only a built browser did.

Check: `scripts/check-imports.py` looks up every module address our code imports in the real Firefox source, in CI, before any build.

## A Firefox object was removed and search broke

What happened: the start page search, the first-run search choice and the onion engines used `Services.search`, which this Firefox no longer has.

Why: the code was written from memory of older Firefox versions.

Check: `scripts/check-services.py` compares every `Services.*` name we use with the list in the Firefox source, in CI.

## A list out of order would have stopped the Firefox build

What happened: the `EXTRA_JS_MODULES` list in `ui/painz/moz.build` was not in alphabetical order. The Firefox build system refuses that, hours into a build.

Check: `scripts/validate.py` fails when a `moz.build` list is out of order.

## Stray control characters in files

What happened: Python written through a shell heredoc turned `\n` and `\1` into real control characters, which broke several files.

Why: the shell tool rewrites backslash sequences inside heredocs.

Check: `scripts/validate.py` rejects control characters in text files. Files are written with the editor tools, not through heredocs.

## An install test that passed while installing nothing

What happened: the Windows install and uninstall test looked green, but no install had happened.

Why: the program is `painz.exe`, not `firefox.exe`, and the Windows launcher returns at once, so the test read an empty result as a pass.

Check: the test fails when there is no install record, the wrapper and test use `-wait-for-browser`, and the setup command writes a report file the test reads.

## A report file that was never written

What happened: the setup command's report was opened in append mode, which fails when the file does not exist yet.

Check: the report uses `appendOrCreate`, and the browser test harness always writes its own report, so a crash shows up as a failure instead of silence.

## Prefs that Firefox ignores

What happened: some privacy prefs no longer exist in this Firefox, and the Remote Settings pref is ignored on release builds.

Check: `scripts/check-prefs.py` checks every pref and policy name against the Firefox source. Remote Settings is turned off by policy.

## A pinned Firefox that fell behind

What happened: the weekly check of 2026-12-21 failed because Mozilla shipped ESR 153.9.0 while we were pinned to 153.8.0.

Why: nothing is wrong with the check. This entry is here so the next update follows the same steps: change `upstream/VERSION` and `upstream/SHA256` from Mozilla's `SHA256SUMS`, change the "Applies to" line in each patch, and let the CI build prove the patches apply before calling it done.

Check: `weekly-check.yml` already fails when the pin is behind.
