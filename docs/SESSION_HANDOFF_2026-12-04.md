# Session handoff, 2026-12-04

The most recent session. Read this before anything else.

## Resumed on 2026-12-08, then the owner's PC was closed (read this first)

The owner said go on 2026-12-08, so the pause below was lifted. Done since: pull requests 1 to 4 merged, 15 and 16 closed, every action pinned to a commit hash, the accessibility audit on puppeteer 26 and Node 22 (green), search engines and more browser tests written. The Linux build with all of Sprint 2 is running on GitHub (run 47971957778, started 02:3x UTC). It runs in the cloud, so it finishes whether or not any computer is on. Nothing local needs to stay running.

When a session resumes: read `gh run view 47971957778`. If it passed, continue the runbook at step 1 below (browser tests, a 600 second smoke capture, the AppImage), then the Windows steps and `beta-release.yml`. If it failed, read the log, fix the cause and start it again. Artifacts stay on GitHub for 90 days.

## PAUSED by the owner on 2026-12-05 (lifted on 2026-12-08) (read this before anything else)

The owner was called away and asked for work to stop at a safe point and for every process related to the project to end. Nothing is running: the last Linux build (run 47497446121) was cancelled, no workflow is in progress, the local preview server and every watcher were stopped, and everything is committed and pushed. Do not start a build, a test run or a release until the owner says go. The standing orders to run without stopping, and the beta runbook below, resume only on that word.

Where it stopped: the Linux build with all of Sprint 2 had just restarted (about 15 minutes in) and was cancelled. Nothing from the Sprint 2 interface work has been seen in a running build. There is no beta draft. To resume, follow the runbook below from step 1 and start the Linux build again with `build.yml` (build_linux).

## Beta runbook (written 2026-12-05, the owner is offline and asked for unattended work)

Standing order: keep going, check the running build about every 30 minutes, do not stop between steps. The owner wants Sprint 2 finished with suites and audits, then a beta release. A release here means a DRAFT pre-release made by `beta-release.yml`: it publishes nothing, and the owner presses Publish.

State at this point:

- Linux build with all Sprint 2 work: `build.yml` run 47496601421 (started 2026-12-05). Windows build with the early work: run 47386095516 (compiled, 134 MB, painz.exe). a11y audit passes (run 47496566559).
- The Windows install test (`installer-test.yml`) failed honestly on the old Windows build because `painz.exe` is a launcher. The fix (`-wait-for-browser`, a `--report` file) is in the repo but only a new Windows build contains the handler change.

Steps, in order. Never run two builds of one platform at once.

1. When the Linux build finishes: read its failure if any and fix. If it passed, run `browser-tests.yml` (build_run_id = the Linux run), `smoke.yml` with `idle_seconds=600` and `overlay_config=false`, and `package-linux.yml`. Read each report. Fix real failures, rebuild only if needed.
2. Start `build-windows.yml` on the latest commit (it reuses the compiler cache, so it should be faster). When it finishes run `package-windows.yml` and `installer-test.yml` on it. The test must report `RESULT: the install, Doctor and uninstall ran`.
3. Run `a11y.yml` on the latest commit.
4. Run `beta-release.yml` with version `0.1.0-beta.1` and the run ids. It refuses unless the evidence is good. Never edit it to get past a refusal: fix the cause.
5. Report in the final message exactly what passed, what failed and what is unverified. The owner's own Windows keyboard and screen reader pass (design/TESTING.md section 6) is never claimed as done.

Do not weaken a check to make it pass. Do not publish. Do not touch the AGENTS.md rule about builds.

## Update, later on 2026-12-04

State: the owner gave the go for Sprints 2 to 4 (decision 50). Run them without stopping until the public beta, make no release, spend nothing, keep the owner's PC cool (all builds on GitHub Actions). See the standing orders in `AGENTS.md`.

Done since the notes below:

- The first Linux build compiled (run 47329847141). The run shows red only because of an sccache cleanup step, now fixed. The archive was downloaded, its checksum matches and its branding strings read Painz. The binary's `--version` still says Mozilla Firefox.
- `smoke.yml` starts a finished build headless, optionally overlays the current `config/`, and reports installed add-ons, request URLs, host names and screenshots. The first smoke showed the idle browser calling Mozilla's services, so the zero-telemetry claim is still only a design target. The config now switches off Remote Settings (by policy), push, region, add-on updates, media plug-ins, encrypted media, DNS over HTTPS and Safe Browsing. Later smoke runs show the connection count falling. Read the newest smoke report before claiming anything.
- `check-prefs.py` runs in CI and confirms every pref and policy name exists in the pinned source. It already caught dead names (Pocket policy, two telemetry prefs).
- uBlock Origin 1.77.4 is pinned in `upstream/UBLOCK` and bundled by `overlay-config.sh`. Not yet seen running.
- Patches: 0001 (chrome stylesheet, square corners, inside focus rings), 0002 (registers the Painz component). Icons: 8 generated from the prototype set. Mozconfig: `--with-app-basename=Painz`.
- `ui/painz/` has the setup engine (verify, copy and swap, shortcuts, uninstall entry, Doctor, uninstall with a look-again receipt) and the silent command line. It has not run. The setup window is still a placeholder: the design in `design/prototype/setup.html` has to be wired to the engine.
- `build-windows.yml` (manual) exists. Its first run showed that `start-shell.bat` returns at once and does not run the command, so the Windows build did not start. The fix is in progress: call MozillaBuild's own bash directly.
- Design lock: `design/SETTINGS_MAP.md` and `design/SPECS.md` close the listed gaps. Tag `design-v1` is set.

Next, in order: get a Windows build to compile on a free runner, run the next Linux build with everything above, check the smoke screenshots against the design, wire the setup window to the engine, add an install and uninstall test on a Windows runner, then Sprint 2 interface work (toolbar, tabs, settings pages, themes) judged by screenshots, then Sprints 3 and 4 as in `PLAN_TO_PUBLIC_BETA.md`.

## What was built

- The whole interface as an interactive prototype in `design/prototype/`: tabs, workspaces, split view, Tor window, Burn, settings, eight palettes, downloads, find, bookmarks, history, passwords, import, five error pages, permission prompts, command palette and a status bar.
- The brand sheet, installer and first-run flow, website and six Instagram cards (as PNG files in `design/social/`).
- The official p4inz logo, used everywhere in the prototype, with generated icons and favicon files.
- The build pipeline: pinned Firefox ESR 153.8, a verified download, a patch applier, an overlay step, a Linux build job and a release job.
- The privacy layer in `config/`, the branding pack in `ui/branding/painz/`, and the scripts that generate and apply them.
- The documents: roadmap (60 milestones in six sprints), plan, implementation plan, wording audit, test script, and the rules in `AGENTS.md`.

## What was verified

- The prototype passes an automated audit: zero native form controls on every page, every text pair at least 4.5:1 and every control border at least 3:1 across eight palettes, and no uppercase text.
- Reduce motion switches off all animations, including those on pseudo-elements.
- Every pref and policy name in `config/` was checked against the real ESR 153.8 source.
- The overlay step runs against the real source tree, locally and in CI.
- The cheap `check` CI job passes on every push and now runs `scripts/validate.py`.
- GitHub Pages serves the website at the repository homepage and the prototype at `/app.html`.

## What was not verified

- A full Firefox build has not finished. The first attempt failed 17 minutes into the compile and its log was lost when the run hung in GitHub's cleanup step. The second attempt was also killed: GitHub reported that the hosted runner lost communication, which means the compile starved the runner of memory or CPU. The third attempt (run 47329847141) adds 16 GB of swap, leaves one core free (`-j3` with `nice`) and drops debug symbols. It was still running when this note was written.
- Nothing has run inside a built browser: not the branding, not the privacy layer, not the config.
- The screen-reader pass (NVDA and Narrator), the keyboard-only pass and the 200% and 400% zoom pass have not been done by a person. `design/TESTING.md` has the script.
- Windows and macOS builds have not been tried.

## Bugs found and fixed this session

- Cut-corner shapes hid the keyboard focus ring (`clip-path` clips what is outside it). The ring is now drawn inside the shape.
- "Reduce motion" did not stop animations on `::before` and `::after`. It does now.
- Forms used the browser's own "Please fill out this field" bubble. They use a custom inline message.
- Light-theme status colours and the Tor cyan failed contrast. Separate text-safe colours were added.
- Three public claims said more than can be proven. They were softened and listed in `design/WORDING.md`.
- The workflow cancelled a running build whenever anything was pushed. Pushes and manual runs now use different concurrency groups.

## Decisions made

- Builds: try free GitHub runners first, a paid runner only if a cold build does not fit.
- Order after the design: spikes first, then the privacy layer.
- Tor window: a container plus a proxy extension, tested in a spike before committing.
- Instagram: start now as "Design preview" posts that link to GitHub and never to a download.
- The repository follows the Kanvaz standard, with the rules locked in `AGENTS.md` and checked by `scripts/validate.py`.

## Repository setup done this session

Rulesets protect `main` and `v*` tags. Topics, labels, six sprint milestones and the ten Sprint 1 issues (#5 to #14) exist. Secret scanning, push protection and Dependabot are on. A weekly check validates the repo and compares the pinned Firefox ESR with Mozilla's latest. Dependabot opened a pull request to bump `actions/cache` from 4 to 6: review it by hand, because a major version bump can change behaviour.

## Open items

- Resolved on 2026-12-04: Safe Browsing is off and said plainly (decision 42), nothing is signed and there is no in-app updater (decision 48), and the design lock is signed off with a go for Sprints 2 to 4 (decision 50). See `PLAN_TO_PUBLIC_BETA.md`.
- The macOS asset catalogue in the branding template still holds the old icon.
- The installer approach for Windows (Store package first, own installer later) is decided in principle, not built.
- The three manual design checks above.

## Next

1. Read the result of the second Linux build and fix whatever failed.
2. Package it, check the about page and the config in the built browser, and run the network capture.
3. Publish a pre-release with checksums if the audit passes.
4. Start Sprint 1 milestones 1.3 to 1.10 in order.
