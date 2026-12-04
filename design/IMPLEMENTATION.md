# Implementation plan

How the frozen design becomes a real browser. Written 2026-12-04, for one full-time developer, on top of Firefox ESR 153.x.

> **How sure is this?** The structure, order and estimates are solid. The Firefox internals named below (file locations, pref names, API names) are written from knowledge of Firefox and have **not** been checked against the ESR 153.8 source yet. That is exactly what Week 1 (the spikes) is for. Estimates carry roughly ±50%.

## 1. The big idea: restyle first, rebuild later

Most of the prototype is **Firefox features we skin**, not features we write. Firefox already has: tabs, vertical tabs, containers, downloads panel, find bar, bookmarks toolbar, history, password manager, import wizard, permission prompts, error pages, tab hover previews, tab search. The prototype shows *how they should look*; the work is mostly CSS and small markup patches. Genuinely new code is a short list (section 3, "New").

This is why a solo developer can do it. It is also the rule for every decision: **a pref or CSS beats a patch, a patch beats new code.**

## 2. Where our code lives

Everything we add lives in our own folder so Firefox updates rarely conflict with us:

```
ui/                       our additions, copied into the Firefox tree at build time
  painz/                  new component: browser/components/painz/
    content/              chrome:// files: start page, status bar, burn dialog, theme editor, widgets
    modules/              ESM modules: Tor manager, Burn, fingerprint tiers, themes
    themes/               shared CSS: tokens, cut corners, icons, motion
    locales/              Fluent (.ftl) strings, en-US first
  branding/painz/         browser/branding/painz/ (names, icons, about page)
tor/                      pinned tor daemon + hash, per platform
patches/                  small hook patches only (register our component, add the status bar element)
config/                   policies.json, painz.cfg (already exists)
```

Rules: new files are free; edits to Mozilla's files must be tiny, single-purpose patches listed in `patches/series`. Our CSS is loaded by one added line, not by editing Mozilla's stylesheets.

## 3. Feature map: prototype to Firefox

Difficulty: **S** = restyle/pref, **M** = small code, **L** = real new code. "Verify" = confirm in the Week-1 spike.

| Prototype feature | How we build it on Firefox | Size | Milestone |
|---|---|---|---|
| Colours, fonts, cut corners, icons, motion | Shared CSS tokens + `clip-path` classes in chrome stylesheets; SVG icon set replaces Firefox icons | M | M2 |
| Vertical tabs, collapsible sidebar | Firefox ships vertical tabs in recent versions. Verify in ESR 153, then restyle. If missing, port as a sidebar | S–L | M2 |
| Horizontal tabs, pinned tabs, tab drag | Native; restyle | S | M2 |
| Tab hover preview, tab search | Native (hover preview, "List all tabs"); restyle | S | M2 |
| Workspaces | Built on **Containers** (userContextId) with a sidebar switcher and per-workspace connection | M | M2 |
| Split view | Verify whether ESR 153 has it. If not, build a two-`browser` layout | L | M2 |
| Protection panel (shield) | Restyle the existing tracking-protection and site-identity panels, add our fingerprint tier control | M | M2 |
| Fingerprint tiers Standard / Strict / Tor-level, per-site | Prefs `privacy.fingerprintingProtection` (FPP) and `privacy.resistFingerprinting` (RFP). Verify the **per-site override** pref | M | M1 |
| Tracker blocking | Strict ETP + bundled uBlock Origin (pinned XPI) | S | M1 |
| Zero telemetry | `painz.cfg` + `policies.json` (already started) + build flags | S | M1 |
| Start page (local, fastfetch panel) | Our own page at `chrome://painz/content/start.html`, set as new tab via `AboutNewTab.newTabURL`. Verify | M | M1 |
| Search engine list incl. hidden onion engines | `policies.json` SearchEngines + a small ESM that adds onion engines only when the Tor setting is on | M | M1 |
| Status bar (workspace tags, fp/net/trk) | New toolbar element at the bottom (one hook patch) + our module | M | M2 |
| Command palette (Ctrl+K) | New: HTML panel + action registry. Firefox "Quick Actions" is a possible base | L | M2 |
| **Tor window** | Private window using a dedicated container; a built-in WebExtension routes it through `127.0.0.1:9050` (SOCKS5, `proxyDNS`) via the proxy API's per-container support. Tor daemon spawned by `Subprocess` and controlled over the control port (new identity, circuit). Verify per-container proxy | L | M3 |
| Circuit panel, New identity | Tor control protocol from our ESM module | M | M3 |
| Onion-Location, `.onion` | `.onion` resolves through SOCKS; Onion-Location header handled by a small observer | M | M3 |
| Burn | `Services.clearData` (history, cookies, cache, tabs) + window close. Needs an automated "nothing left" test | M | M2 |
| Settings pages, custom widgets | New `painz-*` custom elements (switch, dropdown, slider, colour picker, checkbox, radio) used in our about: pages. Firefox's own `moz-*` elements could be a starting point but are restyled | L | M2 |
| Theme editor, 8 palettes, share file | CSS custom properties + Firefox's theme system (`browser.theme`) so community themes still work | M | M2 |
| Downloads panel, find bar, bookmarks bar, history, passwords, import | Native features; restyle CSS and small markup patches | S–M | M2 |
| Error pages (HTTPS, blocked, offline, cert, crash) | Restyle `about:neterror`, `about:certerror`, `about:blocked`; rewrite copy | M | M2 |
| Permission prompts | Restyle native permission panel | S | M2 |
| Malicious-site protection (local lists) | Open item **O1**: Firefox's built-in Safe Browsing talks to Google. M1: switch remote checks off; our own list source is a research task | L | M1–M3 |
| Installer + first-run wizard | Windows: package for the Microsoft Store (MSIX) first; own installer later. First run: our own about: page | M–L | M4 |
| Updater | Firefox's MAR update system pointed at our update feed on GitHub. Signing key = open item **O2** | L | M4 |
| Branding | `browser/branding/painz/`: name, icons, about page, no Firefox marks | M | M1 |
| Sync (later), AI (later) | Not in 1.0 | — | later |

**New (real code):** Tor manager, command palette, status bar, workspaces layer, `painz-*` widgets, theme editor, fingerprint-tier UI, split view (if missing), update feed. Everything else is a skin.

## 4. Week 1: the de-risking spikes

Nothing else starts until these answer. Each has a clear pass/fail and a day budget.

| Spike | Pass means | Days |
|---|---|---|
| S1 First green CI build on Linux | The Actions workflow produces a running browser archive | 1–2 |
| S2 Add one file + one CSS line | Our `ui/` folder is copied in, registered, and a visible change shows up in the browser | 1 |
| S3 Per-container proxy | A container's traffic goes through a local SOCKS proxy; others do not | 1 |
| S4 Per-site fingerprint override | One site gets a different tier than the rest | 0.5 |
| S5 Burn | After `clearData` there is no history, cookies or cache in the profile folder | 0.5 |
| S6 Vertical tabs and split view | Learn what ESR 153 ships natively so M2 is scoped honestly | 0.5 |
| S7 Windows build in CI | MozillaBuild on a hosted runner finishes inside the 6-hour limit (or we choose a bigger runner) | 2 |

If S1 or S7 fail, the CI strategy changes (section 7) before anything else is built.

### Spike results so far (2026-12-04, checked against the real ESR 153.8 source)

| Spike | Result |
|---|---|
| S2 overlay | **Works.** `scripts/overlay-ui.sh` copies Mozilla's `unofficial` branding template plus `ui/branding/painz` into the tree; names, icons and installer text all say Painz. Tested locally on the real source. |
| S3 per-container proxy | **Promising.** The proxy API schema has `cookieStoreId` (`proxy.json`), so per-container routing is supported. A working end-to-end test still has to run on a built browser. |
| S4 per-site fingerprint override | **Confirmed.** `privacy.fingerprintingProtection.overrides` is read in `nsRFPService.cpp`. **New finding:** `privacy.fingerprintingProtection.remoteOverrides.enabled` makes Firefox download overrides from Mozilla; it is now locked off in `painz.cfg`. |
| S5 Burn | **Service exists.** `toolkit/components/cleardata/ClearDataService.sys.mjs` is present. The "nothing left on disk" test still has to run on a build. |
| S6 vertical tabs, split view | **Both are built in.** `sidebar.verticalTabs` and `browser.tabs.splitView.enabled` exist. M2 shrinks: these become restyling, not building. |
| Config check | 48 of 50 prefs exist. `extensions.pocket.enabled` and `network.predictor.enabled` are gone from ESR 153 and were removed. All 12 policies in `policies.json` exist in the schema. |
| Start page | `AboutNewTab.newTabURL` has a setter, so our own start page can replace the new tab as planned. Newtab code now lives in `browser/extensions/newtab`. |
| Updates | The unofficial template would call Mozilla's update servers. `DisableAppUpdate` is set so the pre-release never contacts Mozilla; our own feed comes in M4. |
| S1 first CI build | In progress (run 47309015769). Checkout, patches, disk freeing, sccache and bootstrap all passed. The compile is running. |

## 5. Milestones, estimates and "done"

Solo, full-time. Weeks are working weeks.

### M1: Rebrand, debloat, privacy layer (about 3 weeks)
Work: branding pack; telemetry/Pocket/sponsored/studies/remote new-tab removed; `painz.cfg` and `policies.json` verified in `about:config`/`about:policies`; uBlock Origin bundled and pinned; local start page; search engine list; fingerprint tiers wired to prefs; leak-test suite in CI.
**Done when:** a fresh profile makes **no** network request except the optional update check (captured and published); the Firefox name appears nowhere; leak tests pass in CI.

### M2: The interface (about 8 weeks, the largest milestone)
Work, in this order: tokens + cut corners + icons → toolbar and tab strip → sidebar/vertical tabs → workspaces → shield and site panels → settings pages and `painz-*` widgets → theme editor and palettes → status bar → command palette → restyle downloads, find, bookmarks, history, passwords, import, permissions → error pages → Burn → split view.
**Done when:** every screen in the prototype exists in the real browser; axe passes on our about: pages; keyboard-only and NVDA/Narrator runs from `TESTING.md` pass on the real build; contrast script passes in all palettes.

### M3: Tor window (about 5 weeks)
Work: bundle and pin the tor daemon; manager module; Tor container + proxy extension; window chrome (cyan identity, circuit panel, New identity); onion search engines behind the setting; Onion-Location; no-trace guarantee.
**Done when:** check.torproject.org passes in a Tor window; DNS and WebRTC leak tests show nothing outside the circuit; closing the window leaves nothing on disk.

### M4: Beta (about 5 weeks)
Work: updater and feed; installer and first-run wizard; Microsoft Store package; website live; docs; release workflow with checksums; public pre-release.
**Done when:** a stranger can download, verify, install, update and uninstall on all three platforms, and the website's claims match `WORDING.md`.

**Total to a public beta: about 22 weeks (5 to 6 months), plus one week of spikes.** A realistic range is 4 to 8 months.

## 6. Quality gates (every milestone)

- **Patch gate:** CI fails if any patch does not apply cleanly to the pinned Firefox.
- **Privacy gate:** automated network capture and leak tests run on every release build.
- **Accessibility gate:** axe on all our about: pages in CI; manual NVDA/Narrator pass before each release, results recorded in `TESTING.md`.
- **Contrast gate:** the contrast script runs against every palette.
- **Claims gate:** nothing public that `WORDING.md` marks "design target" until its proof exists.
- **Security gate:** rebase onto every ESR point release within a week of Mozilla's release; Tor and uBlock pins reviewed monthly.

## 7. Build and CI plan

- Day to day: edit locally in small pieces (our code is mostly JS/CSS, so you can test UI changes with Firefox's `mach run` incrementally) and let **GitHub Actions** do full builds, so your PC is not stressed.
- Free runners have limited disk and a 6-hour cap. If S1/S7 show a cold build does not fit: (a) a paid larger runner, (b) a self-hosted runner on a spare machine, or (c) sccache-primed builds that make warm builds short.
- Linux first, then Windows, then macOS (Apple Silicon first).
- Keep `sccache` warm and a build matrix that can run one platform at a time.

## 8. Release and update plan

- Releases on GitHub with a `.sha256` per file; the updater feed is static files on GitHub Pages or Releases.
- **Windows:** Microsoft Store (signed by Microsoft). **macOS and Linux:** unsigned until donations fund certificates; AppImage or tarball for Linux, `.dmg` for macOS.
- Update signing key (O2) is created **offline** before the first public beta.
- Each release states the exact Firefox ESR version it is built on.

## 9. Risks (build phase)

| Risk | Impact | What we do |
|---|---|---|
| ESR 153 differs from what this plan assumes | Rework in M2 | Week-1 spikes before committing |
| Cold builds do not fit free CI | Slow loop | Choose runner strategy at S1/S7 |
| Cut-corner `clip-path` clips focus rings and hit areas (already found and fixed once in the prototype) | A11y failure | Rings drawn inside the shape; run the keyboard test on the real build early |
| Burn leaves data behind | Broken promise | S5 plus an automated profile-folder test |
| Per-container proxy does not work as hoped | Tor design changes | S3; fallback is a Tor-Browser-style proxy patch (bigger) |
| Solo burnout | Stall | Milestones stand alone; skin first; cut scope (e.g. split view) before cutting quality |
| Claims outrun proof | Reputation | `WORDING.md` gate |

## 10. First 30 days

| Days | Work |
|---|---|
| 1–2 | S1: first green Linux build. Fix workflow issues. |
| 3 | S2: add `ui/` copy step and one visible change. |
| 4–5 | S3, S4, S5: proxy, fingerprint override, Burn. |
| 6 | S6: what ESR 153 ships (vertical tabs, split view). |
| 7–9 | S7: Windows build in CI; decide runner strategy. |
| 10–14 | M1 start: branding pack, remove telemetry, verify prefs. |
| 15–21 | M1: uBlock, start page, search list, leak tests, privacy gate green. |
| 22–30 | M1 finish; M2 start with tokens, icons, cut corners. |

## 11. Decisions still open

See the questions in the project chat; answers get recorded in `PLAN.md` section 6.
