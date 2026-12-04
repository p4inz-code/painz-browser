# Session handoff, 2026-12-04

The most recent session. Read this before anything else.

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
