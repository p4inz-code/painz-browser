# Plan to public beta

This covers the rest of Sprint 1 and Sprints 2 to 4 of `ROADMAP.md`, rewritten as decisions and evidence. It uses the owner's answers from 2026-12-04 (rows 41 to 44 of `QNA_PLAN_2026-12-04.md`). Dates are estimates for one full-time developer with CI doing the waiting. They are not promises.

## Phase 0: design lock (done: owner go on 2026-12-04)

The owner decided on 2026-12-04 that the designs are locked and pushed first, the team reviews them, and the owner then says go or no-go for the build. The rule, the gaps to close and the sign-off record are in `DESIGN_LOCK.md`. Sprint 1 build work (privacy layer, branding, CI, uBlock Origin, the Windows build) carries on during the review, because it does not touch the interface.

After a go, Sprints 2 to 4 run one after another without stopping, until the public beta. The week counts below start from the go, not from today, and they do not include the team's review time.

## The decisions this plan stands on

1. The public beta ships on Linux and Windows. macOS follows a few weeks later, unsigned.
2. Safe Browsing is turned off and the beta says so. No Google request is made for it.
3. The Tor daemon is the Tor Project's own binaries, pinned.
4. Builds and tests run on GitHub Actions. Nothing heavy runs on the owner's PC.
5. The owner tests on a Windows PC. Linux is tested in CI and in a headless run.
6. Nothing is signed (decision 48). The beta is unsigned and says so. The beta has no in-app updater: its setup updates an installed Painz in place. An in-app updater is required for the first major release after the beta (decision 54).
7. No release is made on the way. Each sprint ends with a draft or an internal build, and the owner publishes by hand.

## What the beta must be able to show

A stranger can download a Windows installer or a Linux archive, check its SHA-256, install it, and use it. Every claim on the site has a recorded check. Where a check does not exist, the site says "planned". The beta is labelled a pre-release.

## Sprint 1 remainder (about 4 weeks)

| Step | Question it answers | Evidence |
|---|---|---|
| 1.1b Smoke job | Does the built browser start and read our settings? | CI launches it headless with a fresh profile and prints the about page, the policy list and the active prefs. |
| 1.4 Zero-telemetry gate | Does it call anything on its own? | CI captures its network traffic for ten minutes with the update check off. The release notes list every host contacted. |
| 1.5 Background connections | Which of Firefox's own services still call out? | The capture from 1.4 is the list. Each host found is turned off by a pref or policy, then the capture is run again. |
| 1.6 uBlock Origin | Is it installed from our own copy, pinned? | Version and SHA-256 in the repo. A test page shows blocked requests. |
| 1.7 and 1.8 | Are the start page and search list ours? | A scan finds no remote start content. The engine list matches `design/`. |
| 1.9 Windows build | Does a Windows build finish on a hosted runner? | A green run with an archive and checksum. If the hosted runner is too small, a larger runner is chosen and costed first. |

Safe Browsing is switched off in this sprint, with the wording in `design/WORDING.md` updated at the same time.

## What the first smoke run found (2026-12-04)

The first Linux build, started idle for two minutes with a fresh profile, contacted these hosts. Each is a candidate for a pref or policy that switches it off. The pref names are not verified yet: each one is checked against the ESR 153.8 source before it is used, and the capture is run again afterwards. The "no telemetry" claim stays a design target until a capture comes back clean.

- Remote Settings and its attachments (`firefox.settings.services.mozilla.com`, `firefox-settings-attachments.cdn.mozilla.net`, `content-signature-2.cdn.mozilla.net`).
- Add-on services (`addons.mozilla.org`, `services.addons.mozilla.org`).
- Region lookup (`location.services.mozilla.com`).
- The update service (`aus5.mozilla.org`, even with the update policy on).
- Push (`push.services.mozilla.com`).
- DNS over HTTPS (`mozilla.cloudflare-dns.com`).
- The H.264 download (`ciscobinary.openh264.org`) and some Google addresses (`gvt1.com`, `gstatic.com`, `recaptcha.net`, `csp.withgoogle.com`) that are probably pulled in by Remote Settings content.

Second smoke result (config with the Remote Settings policy and media prefs): the Mozilla calls fell to a handful, uBlock Origin 1.77.4 installed and active, and the remaining third-party traffic is uBlock Origin updating its own filter lists from six hosts. That is not Painz telemetry, but it is a background connection, so the claim wording must say so (see `design/WORDING.md`). New tab wallpapers still came from Mozilla and are now switched off. The decision whether to freeze uBlock's lists inside the build or keep updates on is open item O9.

The binary also prints "Mozilla Firefox 153.8.0esr" for `--version`, although every branding string reads Painz. The vendor and app name are set in the source tree, and changing the app name moves the profile folder. The owner decided to rename it to Painz with its own profile folder (decision 49). The patch is part of milestone 1.3.

## Sprint 2: the interface (about 10 weeks)

The rule is the one in `AGENTS.md`: a pref or policy first, then a small patch, then new code in `ui/`. Firefox already has vertical tabs and split view, so those are restyled rather than rebuilt.

| Step | Question it answers | Evidence |
|---|---|---|
| 2.1 Tokens and cut corners | Can Firefox's chrome use our shape system? | A themed build where focus rings are visible inside clipped shapes, checked with the keyboard. |
| 2.2 Icons | Do all Firefox icons have Painz replacements? | A scan lists every icon still from Mozilla. The list is empty. |
| 2.3 to 2.5 Toolbar, tabs, sidebar | Do they match the prototype and still work? | Screenshots next to the prototype, plus Firefox's own test suite for the parts we touch. |
| 2.6 Widgets | Are there no native form controls in our pages? | The same rule the validator enforces for the prototype, applied to `ui/`. |
| 2.7 Settings pages | Does every setting write a real pref? | A test sets each control and reads the pref back. |
| 2.8 Themes | Do all palettes pass the contrast rule? | The contrast script from the prototype, run on the real theme files. |
| 2.9 Status bar and palette | Is everything reachable by keyboard? | A keyboard-only run of every command. |
| 2.10 Review | Is it good enough for testers? | An axe run on every new page, the owner's keyboard pass on Windows, and a Linux technical preview as a draft pre-release. |

## Sprint 3: privacy features (about 10 weeks)

| Step | Question it answers | Evidence |
|---|---|---|
| 3.1 Fingerprint tiers | Do per-site overrides survive a restart? | A test sets a tier for a site, restarts and reads it back. |
| 3.2 Burn | Is anything left after it runs? | An automated check of the profile folder for history, cookies, cache and open tabs. The dialog lists what it does not erase. |
| 3.3 to 3.5 Everyday screens | Do downloads, find, bookmarks, passwords, import and error pages follow the design? | Screenshots, plus the error-system checks in `docs/ERROR_SYSTEM.md`. |
| 3.6 Split view and connection profiles | Does each workspace keep its own connection? | A test that two workspaces show different exit routes. |
| 3.7 to 3.9 Tor | Does the Tor window leak nothing? | The daemon is pinned and verified. DNS and WebRTC leak tests pass in a Tor window. Anonymity is never claimed. |
| 3.10 Review | Is it ready for a public look? | An internal beta, and the privacy capture from 1.4 re-run on the full browser. |

## Sprint 4: distribution and trust (about 10 weeks)

| Step | Question it answers | Evidence |
|---|---|---|
| 4.1 Malicious-site protection | Is it off, and does the beta say so? | The pref is locked off, the policy check in CI passes and the site and settings page carry the plain wording. |
| 4.2 Updates without an updater | Can a user move to a new version safely? | There is no in-app updater and no signing (decision 48). The installer upgrades in place, keeps the profile, and the site and release notes give the SHA-256. A test moves an install from one version to the next and the profile survives. |
| 4.3 Windows packaging | Does the installer follow `INSTALLER_PLAN.md`? | An install, repair and no-trace uninstall run on the owner's Windows PC, with the receipt checked against the registry and folders. Because there is no in-app updater (decision 48), the check is that a new installer upgrades in place and keeps the profile. |
| 4.4 Linux packaging | Is there a tarball and an AppImage with checksums? | Both built in CI, started on a clean runner. |
| 4.5 First-run wizard | Can a new user import, choose a level and start? | A scripted run and the owner's walk-through. |
| 4.6 Site and docs | Does every public claim match `design/WORDING.md`? | The claims audit skill run before the site goes live. |
| 4.7 Release pipeline | Does a tag produce files, checksums and notes? | A dry run on a test tag, ending in a draft pre-release. |
| 4.8 Privacy audit | Is each privacy claim proven? | Network capture, EFF and BrowserLeaks results, the Burn test and the Tor leak tests, all published with the release. |
| 4.9 Accessibility audit | Does it work with NVDA, Narrator, keyboard and zoom? | The owner runs `design/TESTING.md` on Windows and the results are recorded. |
| 4.10 Public beta | Is the beta honest? | A draft pre-release on Linux and Windows. The owner publishes it by hand. Nothing is posted publicly before that. |

## What blocks what

- Sprint 2 cannot start its real work until the Windows build runs in CI (1.9), because the owner tests on Windows.
- Free hosted runners only (decision 46). If the Windows build does not fit, it is trimmed and retried, not moved to a paid runner.
- The public beta needs the owner's own Windows keyboard and screen reader pass (4.9). CI cannot replace it.

## Open questions

- O7: which languages after English? Not needed for the beta.

## Estimate

About 34 weeks to a Linux and Windows beta in the likely case, counting from now, against 40 weeks in `ROADMAP.md` because macOS is moved out of the gate. The fast case is about 24 weeks and the slow case about 50. The first number to check is how long the Windows build takes to finish on a hosted runner.
