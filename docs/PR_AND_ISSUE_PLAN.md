# Pull requests and issues: review and fix plan

Written 2026-12-07. This is a plan only. Nothing was built, run, merged or closed. The owner's rules still apply: no build starts without the owner's word, nothing is published, no spending.

## Status on 2026-12-08, after the owner said go

Pull requests 1 to 4 were merged. Pull requests 15 and 16 were closed with a note, and the accessibility audit was moved to puppeteer-core 26 with Node 22 pinned (the lock file now reports no known vulnerabilities, and the audit ran green). Every action is pinned to a commit hash and the validator enforces it. The search engines for issue 12 are written (policy list, typing suggestions off, a tested hidden onion group). The browser tests gained checks for the engine list, the brand files, Burn closing tabs, onion addresses opening in the Tor window and no private address from WebRTC there. The next step is the Linux build.

## Why the pull requests were not merged (as first written, 2026-12-07)

Merging was attempted for the first one and the permission layer refused it, so none were merged. That is the right outcome until the owner says so. This page gives the owner what is needed to decide in one read.

The six open pull requests are all from Dependabot. Every one of them shows a green `check` job, but that job only validates the repository and applies patches. It never runs the workflows that the bumps change (manual builds, packaging, releases, the accessibility audit), so the green mark proves nothing about the change itself. Each one was judged from the upstream release notes instead.

## The six pull requests

| # | Change | Risk | Decision | What would verify it |
|---|---|---|---|---|
| 1 | `actions/cache` 4 to 6 | Low. v5 moved to Node 24 and v6 moved to ES modules. Both need a runner of 2.327.1 or newer, and the repository uses only GitHub-hosted runners. | Merge | The next manual build restores its source cache. |
| 2 | `softprops/action-gh-release` 2 to 3 | Low. The only change is the Node 24 runtime. It is used once, in the release job that runs on a tag. | Merge | A dry run of the release job on a test tag, which ends in a draft. |
| 3 | `mozilla-actions/sccache-action` 0.0.9 to 0.0.11 | Low. Patch releases (tar on every platform, dependency bumps). The step already has `continue-on-error`, so it cannot fail a finished build. | Merge | The next build's sccache step. |
| 4 | `actions/download-artifact` 4 to 8 | Low to medium. v5 changed paths only for downloads by artifact id, and the repository downloads by name. v8 errors on a hash mismatch, which is a safety gain, and skips unzipping non-zip files, which does not apply to normal uploads. It is used once, in the release job. | Merge | The release job dry run, with the same check as #2. |
| 15 | `puppeteer-core` 23 to 26 and `basic-ftp` in `tests/a11y` | Medium. Puppeteer 25 needs Node 22 or newer and the accessibility workflow does not pin Node, so it would run on the runner's default. | Close, and replace with one manual change (below) | `a11y.yml` after the manual change. |
| 16 | `puppeteer-core` 23 to 26 and `zod` in `tests/a11y` | Same bump as #15, so the two conflict. | Close, same replacement | Same. |

The merge order for 1 to 4 does not matter, but they touch some of the same workflow files, so Dependabot may need to rebase the later ones. Merging each pushes to `main`, which starts the cheap `check` job once. It does not start a Firefox build.

### The replacement for #15 and #16

One manual change, made once and checked once:

1. In `.github/workflows/a11y.yml`, add `actions/setup-node` pinned to Node 22 before `npm ci`.
2. Bump `puppeteer-core` and refresh the lock file with `npm install --package-lock-only --ignore-scripts` in `tests/a11y`, so the transitive `basic-ftp` and `zod` fixes come in too.
3. Check that `headless: "new"` in `tests/a11y/run.mjs` is still accepted by the new version, and change it to `true` if it is not.
4. Run `a11y.yml` once. It is a small job on a hosted runner, not a Firefox build, but it still runs a workflow, so it waits for the owner's word. The result must be the same as the last green run: no serious or critical faults.

## Pinning every action (AGENTS.md rule)

`AGENTS.md` says every GitHub Action is pinned, and today they are pinned to tags, which can move. The plan is to pin each to its commit, keep the tag in a comment so Dependabot can still propose updates, and let a validator rule fail any `uses:` line that is not a 40 character hash. The commits below were read from GitHub on 2026-12-07 for the versions the plan would land on after the merges above.

| Action | Tag | Commit |
|---|---|---|
| `actions/checkout` | v7 | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| `actions/upload-artifact` | v7 | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` |
| `actions/download-artifact` | v8 | `9000827ccba6bdab643e8b6fd33ac0654aef8333` |
| `actions/cache` | v6 | `55cc8345863c7cc4c66a329aec7e433d2d1c52a9` |
| `mozilla-actions/sccache-action` | v0.0.11 | `fc920bf0ec8de6ee65d409111f7ec508035751ba` |
| `softprops/action-gh-release` | v3 | `88b783939ccdbabad21b9a37510aed7fad5f2e60` |
| `actions/upload-pages-artifact` | v3 | `56afc609e74202658d3ffba0e8f6dda462b719fa` |
| `actions/deploy-pages` | v4 | `d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e` |
| `actions/configure-pages` | v5 | `983d7736d9b0ae728b81ab479565c72886d7745b` |
| `actions/setup-node` | v4 | `49933ea5288caeca8642d1e84afbd3f7d6820020` |

Do the pinning after the merges, so it does not fight Dependabot. It changes every workflow file, so it should land in one commit with the validator rule.

## The ten open issues (Sprint 1)

Each one is checked against what exists in the repository today. "Close" means the evidence is already there and the owner can close it. Nothing was closed.

| # | Milestone | State | What closes it |
|---|---|---|---|
| 5 | 1.1 First green Linux CI build | Done in substance. The first Linux build compiled on 2026-12-04 (run 47329847141). The run showed red only because of a cleanup step that is now fixed. | Close, citing that run. |
| 6 | 1.2 Spikes S2 to S6 on a real build | Source checks done. Needs a real build. | `browser-tests.yml` on the next Linux build covers the per-container proxy and the per-site fingerprint override. Burn and native tabs are covered by its Burn and window checks. |
| 7 | 1.3 Branding everywhere | Mostly proven. The program is `painz.exe` with its own profile folder. The vendor field in `--version` may still read Mozilla. | Add a string scan to the browser tests that fails on a visible Firefox, Nightly or Mozilla product name, then run it. |
| 8 | 1.4 Zero telemetry verified | A 90 second capture is clean except for uBlock Origin. The required capture is ten minutes. | `smoke.yml` with 600 seconds, then `scripts/check-capture.py` green. |
| 9 | 1.5 Background connections removed | Same evidence as #8. | Same run. |
| 10 | 1.6 uBlock Origin bundled and pinned | Installed and active in a test run. Blocking is untested. | The ad-script check in `browser-tests.yml`. |
| 11 | 1.7 Local start page | Written and previewed. Never seen in a build. | The start page check in `browser-tests.yml`. |
| 12 | 1.8 Search engines | Not started. | See "Search engines" below. |
| 13 | 1.9 Windows build in CI | Done. A free runner compiled and packaged it (run 47386095516). | Close, citing that run. |
| 14 | 1.10 macOS build in CI | Deferred by decision 41 to after the Windows and Linux beta. | Leave open and move to a later milestone, or close with a pointer to decision 41. |

### Search engines (issue 12), planned

1. Use the existing `SearchEngines` policy in `config/distribution/policies.json`. It already sets DuckDuckGo as the default. Extend it with `Remove` for engines that send a query to a company with an advertising business as a default, and `Add` for the engines in the design (Startpage, Brave Search, Mojeek, Wikipedia).
2. The hidden onion group (an onion search engine and a Tor-aware one) is added only when `painz.tor.enabled` is on, from `PainzStartup`, never from the policy, so it cannot appear while Tor is off.
3. Check each policy key against `Policies.sys.mjs` with `scripts/check-prefs.py`, as for every other policy.
4. Evidence: a browser test that lists the engines and checks the default and the absence of removed ones.

## Problems found during the work that have no issue yet

These should be opened as issues. Each has a cause, a fix and the evidence that proves it.

| Problem | State | Fix | Evidence |
|---|---|---|---|
| The Windows install and uninstall test exited at once with no work done | Cause found: `painz.exe` is a launcher that exits while the real process runs. | Already in the repository: `-wait-for-browser`, and a `--report` file written by the handler. | A new Windows build, then `installer-test.yml` printing `RESULT: the install, Doctor and uninstall ran`. |
| An unsorted module list stopped the Firefox build | Fixed. | The list is sorted and `validate.py` now rejects an unsorted one. | `validate.py` and the next build. |
| A style sheet used a name that clashed with a global | Fixed in three pages. | `scripts/check-live-pages.py` now parses each page's scripts together. | The check in CI. |
| The first accessibility audit found a button inside a tab | Fixed. | The close control is no longer a button. | `a11y.yml` green. |
| uBlock Origin fetches its filter lists from six public hosts | Open question O9. | Decide: update lists in the background and disclose it, or ship frozen lists and update with each release. | The decision, then `allowed-hosts.txt` and `design/WORDING.md`. |
| `--version` may print "Mozilla Firefox" | Cosmetic, not confirmed on the new build. | If it persists, try the vendor option in a configure-only check before changing anything else. | A browser test reading the version string. |
| Tor leak checks cover routing and fail-closed only | DNS and WebRTC are not tested. | Add a DNS leak page request and a WebRTC check to `browser-tests.yml`. | The new checks. |
| Burn test does not count open tabs | Partial. | Count tabs after Burn in the browser test. | The new check. |

## Order of work when the owner says go

This is the same order as the runbook in `docs/SESSION_HANDOFF_2026-12-04.md`, with the pull request work added in front, because it is cheap and it changes the workflows that the builds use.

1. Merge pull requests 1 to 4 (or the owner merges them), pull, and confirm the `check` job.
2. Close 15 and 16, make the one manual puppeteer change, and run `a11y.yml` once.
3. Pin every action by commit and add the validator rule.
4. Start the Linux build (`build.yml` with `build_linux`). Then the browser tests, the 600 second capture and the AppImage on it.
5. Add the missing checks listed above (branding string scan, search engine list, Tor DNS and WebRTC, Burn tab count) and run them in the same pass, so one more build is not needed for them.
6. Start the Windows build, package the setup, and run the install and uninstall test.
7. Run `beta-release.yml`. It refuses unless the evidence is there.

Only step 4 onwards starts Firefox builds. Steps 1 to 3 start only small checks.

## What needs the owner

- A yes on merging pull requests 1 to 4, or to merge them by hand.
- A yes on closing 15 and 16.
- A decision on O9 (uBlock Origin list updates).
- A word to start any build or workflow run. Until then nothing runs.
