# Technical overview

How Painz Browser is put together today. For the reasons behind the choices, see [PLAN.md](PLAN.md). For what comes next, see [ROADMAP.md](ROADMAP.md).

## The idea

Painz is a fork of Firefox ESR. The repository holds only our changes. The Firefox source is downloaded, checked against a pinned SHA-256, changed by our files and built. This keeps the repository small and makes each Firefox update a small, reviewable change.

```
firefox-<ESR>.source.tar.xz          pinned in upstream/VERSION and upstream/SHA256
        |  scripts/fetch-source.sh   download, verify, unpack a fresh tree
        v
   patches/series                    scripts/apply-patches.sh: dry-run each patch, then apply
        v
   ui/                               scripts/overlay-ui.sh: copy our files into the tree
        |                              ui/branding/painz  + Mozilla's "unofficial" template
        v                              ui/painz           (interface code, from Sprint 2)
   mozconfig/<platform>.mozconfig    ./mach build, ./mach package
        v
   config/                           scripts/overlay-config.sh: policies, autoconfig prefs
        v
   archive + SHA-256                 uploaded as a build artifact, later a draft release
```

## The privacy layer

Three levels, from least to most invasive, matching the rule "a pref or policy, then a small patch, then new code":

1. `config/distribution/policies.json`: Firefox enterprise policies (telemetry off, studies off, no update checks in the pre-release, HTTPS-only, tracking protection, default search engine).
2. `config/painz.cfg` with `config/defaults/pref/autoconfig.js`: preferences set at startup. Telemetry and background connections are locked. Tracking and fingerprint settings are defaults the user can change.
3. Patches in `patches/`: none yet. Added only when a pref cannot do the job.

Every pref name was checked against the real ESR 153.8 source. Two prefs the first draft used no longer exist there (Pocket and the network predictor) and were removed. One setting was added after the check found it: `privacy.fingerprintingProtection.remoteOverrides.enabled` is locked off, because it would fetch data from Mozilla's servers.

## Branding

Mozilla's `browser/branding/unofficial` template is called "Nightly", so it cannot ship. `scripts/make-branding.py` reads every icon in that template and writes a Painz replacement of the same size and format from the official logo (the private-window icons use a cyan variant). Hand-written text files hold the names, the update-page URLs and the Windows installer strings. `scripts/overlay-ui.sh` copies the template, lays `ui/branding/painz` over it and refuses to continue if a Nightly or Mozilla product name is still present.

## The CI workflow

`.github/workflows/build.yml` has three jobs.

| Job | Runs | Does |
|---|---|---|
| `check` | Every push and pull request | Validates the repo, fetches and verifies the source, applies patches, runs the overlay |
| `linux` | By hand or on a `v*` tag | Frees runner disk, builds with sccache, packages, overlays the config, writes a checksum, uploads the archive and the build log |
| `release` | Tags only | Publishes the archive and checksum as a pre-release |

The build runs from `/mnt` because the free runner's main disk is too small for a Firefox build. A failed build prints its errors and uploads `build.log`. Pushes and tag or manual runs use separate concurrency groups, so a push never cancels a long build.

## The prototype

`design/prototype/` is plain HTML, CSS and JS with no bundler.

| File | Role |
|---|---|
| `index.html`, `app.js` | The browser shell: tabs, workspaces, split view, Tor window, settings |
| `widgets.js` | Our own switch, dropdown, slider, colour picker, modal and tooltip, plus the logo |
| `screens.js` | Downloads, find, bookmarks, history, errors, permissions, passwords, import |
| `motion.js` | Start-up assembly, glint, shard drift, sweeps, theme fade |
| `styles.css` | All styling, driven by CSS variables |
| `brand.html`, `setup.html`, `social.html` | Brand sheet, installer and first run, social cards |
| `../../site/` | The website. `scripts/make-site.py` puts its pages in one shared frame, adds the prototype as `app.html` and writes the public list of releases |
| `shim.js` | Shared globals for the standalone pages |

Design rules that the validator enforces: no native form controls, no rounded corners, no uppercase text, one asset version across pages. Focus rings are drawn inside the cut-corner shapes because `clip-path` hides anything outside them.

## What the source check proved

Checked against the unpacked ESR 153.8 source on 2026-12-04.

| Question | Answer |
|---|---|
| Does Firefox have vertical tabs? | Yes: `sidebar.verticalTabs` |
| Does Firefox have split view? | Yes: `browser.tabs.splitView.enabled` |
| Can fingerprint protection be set per site? | Yes: `privacy.fingerprintingProtection.overrides` is read in `nsRFPService.cpp` |
| Does the proxy API support per-container routing? | Yes: `cookieStoreId` is in the proxy schema |
| Is there a service to clear browsing data? | Yes: `ClearDataService.sys.mjs` |
| Can the new tab page be replaced? | Yes: `AboutNewTab.newTabURL` has a setter |
| Do the policies in `policies.json` exist? | Yes, all 12 |

## Limits to know about

- Nothing here has run inside a built browser yet. The checks above read source code, they do not prove behaviour.
- The unofficial branding template carries a macOS asset catalogue (`Assets.car`) that still holds the old icon. It needs a fix before a macOS build is shown to anyone.
- A Windows or macOS build has not been tried.
