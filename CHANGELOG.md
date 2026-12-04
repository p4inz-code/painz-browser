# Changelog

All notable changes to Painz Browser are documented here. There is no release yet, so everything is under Unreleased.

## [Unreleased]

### Added
- A local start page (milestone 1.7). The new tab and home page are a Painz page shipped inside the browser, with a search box that uses the default engine and no network request of its own. `PainzStartup` sets it when the profile is ready. Unseen in a running build until the next one.
- The setup window is now the design itself. `scripts/make-setup-page.py` turns `design/prototype/setup.html` into the real window at build time (no demo tabs, no example labels, no hard-coded results), and `ui/painz/live/setup-live.js` connects it to the engine: real drives and free space, the payload check, a real install with progress, Doctor with the checks the engine actually has, and an uninstall receipt built from what was looked at. It starts on Manage when Painz is already installed. Not run yet.
- Icons, first batch (milestone 2.2). `scripts/make-chrome-icons.py` writes Firefox-named SVGs for back, forward, home, menu, new tab, burn (flame), pin and sync from the prototype's icon set, and the overlay replaces Mozilla's files of the same name, failing if a name no longer exists. The rest stay Mozilla's for now, and none of this has been seen in a running build.
- The setup engine (milestone 4.3, started early). `ui/painz/` adds a Painz component, registered by `patches/0002-painz-component.patch`: a command line (`--painz-setup install|uninstall|doctor --silent`) and a setup engine that verifies every file against a SHA-256 list, copies beside the destination and swaps, writes a per-user uninstall entry and shortcuts, runs Doctor, and uninstalls from an install record with a look-again receipt. Nothing here has run yet. The setup window is still the prototype.
- Own app name (decision 49). Both build configs set `--with-app-basename=Painz`, so Painz uses its own profile folder and never opens a Firefox profile. The vendor field still reads Mozilla in the binary, and the effect is unchecked until the next build.
- Sprint 2 begins (milestone 2.1). `patches/0001-painz-chrome-stylesheet.patch` registers and imports `ui/chrome/painz.css`, which sets Firefox's radius tokens to zero and draws focus rings inside controls. The patch applies cleanly to ESR 153.8.0. How it looks in a running build is not checked yet.
- uBlock Origin 1.77.4 is bundled. `upstream/UBLOCK` pins its version, URL and SHA-256 (the Firefox build signed by Mozilla), and `scripts/fetch-ublock.sh` verifies it and places it in `distribution/extensions/`. Not yet proven on a running build: the smoke run has to show it installed and blocking.
- Design gaps closed as written specs. `design/SETTINGS_MAP.md` maps every real section of Firefox ESR 153.8's settings page (taken from the source) to Painz. `design/SPECS.md` covers context menus, system dialogs, the window frame on three systems, reader and PDF views, extensions, forced colours, zoom, right-to-left, motion, icons, the privacy pages and the no-sync statement.
- Background connections, first pass (milestone 1.5). The privacy layer now switches Remote Settings off with the `DisableRemoteSettingsAndAcceptSecurityConsequences` policy (a pref does not work on release builds), turns off push, region lookup, add-on and system add-on updates, media plug-in downloads, DNS over HTTPS, the captive portal check and Safe Browsing, and a CI check confirms every pref name exists in the pinned Firefox source. Not yet proven: a smoke run on the new config has to show the idle connections are gone. The cost is no CRLite revocation filters and no add-on blocklist updates until we pick our own source.
- Design lock. `docs/DESIGN_LOCK.md` sets the order: close the design gaps, freeze and push, team review through a `design-review` issue template, then a written go from the owner before any Sprint 2 build work. `PLAN_TO_PUBLIC_BETA.md` now has a Phase 0 and the first smoke findings (the hosts an idle build contacts).
- Plan to public beta. `docs/PLAN_TO_PUBLIC_BETA.md` turns Sprint 1 to 4 into decisions and evidence, using the owner's answers: Linux and Windows first, Safe Browsing off and said plainly, the Tor Project's pinned binaries, and CI for everything heavy.
- A smoke workflow. `smoke.yml` starts a finished build headless and reports the product name, the policy file and the addresses it connects to while idle.
- First proven Linux build. Build 3 (run 47329847141) compiled Firefox ESR 153.8.0 as Painz in about 1.5 hours and produced an 82 MB archive with a matching SHA-256. The branding strings read Painz, and `policies.json` and `painz.cfg` are in the archive. It has not been run yet, so the privacy settings are still unchecked on a running build.
- Bundled typography. The interface uses IBM Plex Sans and IBM Plex Mono (SIL Open Font License), shipped as files with pinned checksums, never loaded from the web. The type scale has eight steps and only the weights that are bundled.
- A design audit. `python scripts/design-audit.py` looks for the habits that make a screen feel machine-made (gradient text, glass, glows, stock fonts, icon-card grids, giant stat cards, three-beat taglines, invented numbers) and runs in CI. `docs/DESIGN_AUDIT.md` lists the rules.
- The interface prototype. A clickable, offline prototype of the whole browser in `design/prototype/`: tabs, workspaces, split view, the Tor window, Burn, settings, eight palettes, downloads, find, bookmarks, history, passwords, import, five error pages, permission prompts, a command palette and a status bar. Run it with `python design/serve.py`.
- Brand, installer, website and social cards. A brand sheet, an installer and first-run flow, a website design and six Instagram cards (exported as PNG files in `design/social/`).
- The build pipeline. Fetches the pinned Firefox ESR 153.8.0, verifies its SHA-256, applies `patches/series`, overlays Painz's files and builds on Linux in GitHub Actions. A failed build prints its errors and uploads the full log.
- The privacy layer. `config/policies.json` and `config/painz.cfg` turn off telemetry, studies, sponsored content and update checks, and turn on tracking protection and HTTPS-only. Every pref and policy name was checked against the real ESR 153.8 source.
- Painz branding. `scripts/make-branding.py` generates every icon and installer image from the official logo, and `scripts/overlay-ui.sh` lays them over Mozilla's template. The build refuses to continue if a Nightly or Mozilla product name is left.
- A validator. `python scripts/validate.py` checks the rules in `AGENTS.md`: required files, JSON, shell scripts, the patch series, the upstream pin, the writing rules, links, and the prototype's design rules. It runs in CI and every week.
- One all-in-one setup. The design now covers install, Manage, Doctor (eight checks), update and a no-trace uninstall with a review screen, three data choices and a receipt. The artwork panel is a live GIF made from the logo, with a still for reduced motion. `docs/ERROR_SYSTEM.md` sets the rules for calm, specific errors, and the design has eight of them.
- A rule against invented numbers. Anything shown as a result must have been measured. Design previews label examples as "Example".
- Installer redesign. The setup window is fully custom, in the style of kinoz's own setup: a drawn title bar, an artwork panel with a step rail, crack-line progress, three checks on the welcome screen, an install-folder step with live validation and a folder picker drawn by Painz. No operating system dialogs or widgets.
- Installer plan. `docs/INSTALLER_PLAN.md` decides the shape (a thin one-file wrapper that starts the browser's own setup page, like kinoz), the silent options, exit codes, safety rules and test. `design/prototype/setup.html` now has six flows: install, first run, update, repair, uninstall and five error screens.
- Roadmap. Six sprints of ten milestones each, with an honest time to a stable build (about 60 weeks).

### Changed
- The build no longer fails on the sccache post step. The compile had finished, but the cache server was gone when the step read its stats.
- Removed the ambient effects (storm shards, film grain, light sweeps, logo float). Motion now answers an action: popups, tab marks and theme changes.
- The website is now an editorial page: a status line, a ruled list of what each feature is and how far along it is, plain answers, and no feature cards, giant statistic or accordion. Two social cards were rewritten to drop three-beat slogans.
- Repository structure. The plan and roadmap moved into `docs/`. Added `AGENTS.md`, `SUPPORT.md`, `CODE_OF_CONDUCT.md`, issue and pull request templates, a weekly check and a GitHub Pages site workflow, in the same shape as the Kanvaz repository.
- Repository rules and settings. Branch and tag rulesets stop force pushes and deletion of `main` and of release tags. Topics, labels, six sprint milestones and the ten Sprint 1 issues are set up. The website is on GitHub Pages at https://p4inz-code.github.io/painz-browser/, with the prototype at `/app.html`.
- The workflow no longer cancels a long build. A push to `main` used to cancel a build started by hand. Pushes and manual or tag builds now use separate concurrency groups.

### Fixed
- Primary and danger buttons turned dark on hover. A generic hover rule was more specific than their own, so the fill went dark under dark text. They now keep their colour.
- Keyboard focus was invisible on cut-corner controls. The corner cut hid the focus ring. The ring is now drawn inside the shape.
- Reduce motion did not stop every animation. Animations on `::before` and `::after` kept running. They stop now.
- Forms showed the browser's own validation bubble. They use an inline message in the Painz style.
- Light-theme status colours and the Tor cyan failed contrast. Separate text-safe colours were added, and every palette is checked.
- The Firefox build was killed by the runner. The compile starved the free runner of memory and CPU, so the build now adds swap, leaves one core free and drops debug symbols.
- Two prefs did nothing. Pocket and the network predictor no longer exist in Firefox ESR 153, so they were removed from the config.
- A hidden network call. Firefox downloads fingerprint overrides from Mozilla's servers. That setting is now locked off.

### Docs
- Public claims are audited. `design/WORDING.md` lists every claim, its status and the proof it needs. Three claims were softened because they said more than can be shown yet.
- A test script. `design/TESTING.md` covers the keyboard-only, NVDA, Narrator, zoom and contrast checks that need a person.
