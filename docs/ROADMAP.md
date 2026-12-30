# Roadmap

**Six sprints. Ten milestones in each. Sixty milestones to a stable 1.0.**

One milestone is roughly one working week of one full-time developer, including testing. A sprint is ten milestones, so about ten weeks. Every sprint ends with a review gate: nothing moves on until the gate passes.

> **Time to a proper stable build: about 60 weeks (14 months).** Realistic range 10 to 20 months. See "How long, honestly" at the bottom.

Last updated 2026-12-30. The steps from the first beta to 1.0 are in [`PLAN_1_0.md`](PLAN_1_0.md). Status on 2026-12-05: **Sprints 1 to 4 in parallel, by the owner's go on 2026-12-04.** The first Linux build compiled. Most later milestones have first-version code and none has run in a build yet. See the status table below. Design phase is finished and lives in [`design/`](../design/).

## Status by milestone (2026-12-23)

"Proven" means it ran in a real build and the result was read. "Written" means the code exists and has passed the checks that do not need a build (unit tests, the rules check, the design audit, the module, Services and pref name checks against the Firefox source). The public beta target is 2026-12-31 (decision 53): features first, then a week of testing with the owner's testers.

| Milestone | State |
|---|---|
| 1.1 Linux build | Proven on Firefox ESR 153.9.0 (run 51337486524, 104 MB archive). The pin moved from 153.8.0, which Mozilla replaced with 153.9.0. |
| 1.3 Branding and app name | Proven: the app name is Painz and the Windows program is `painz.exe`. |
| 1.4, 1.5 Privacy layer | A 90 second capture showed no Mozilla hosts. A 600 second capture on the 153.9 build is running. |
| 1.6 uBlock Origin | Bundled. Filter lists keep updating (decision 51). Blocking is in the browser tests. |
| 1.7, 1.8 Start page and search | The new tab is the local Painz page (proven). Search was fixed for the removed `Services.search` and is in the browser tests on the 153.9 build. |
| 1.9 Windows build | Proven on early work. Rebuild with everything is next. |
| 2.1 to 2.4 Look, toolbar, tabs, window frame | The theme engine and palette are proven in a window. Painz now draws the caption buttons, menus and hover hints as well (decision 52). Written, browser tests added. |
| 2.5 to 2.9 Workspaces, settings, themes, status bar, palette | Proven in part on the Sprint 2 build. The rest is in the browser tests. |
| 3.1, 3.2 Protection levels, Burn | Burn cleared cookies and history on a real browser. The rest is in the browser tests. |
| 3.3 Downloads, find, bookmarks, history | These Firefox panels take the palette from the theme engine and have square corners. Not checked one by one. |
| 3.4 Passwords and import | The first-run import now really imports bookmarks, history and logins (never cookies). Written. |
| 3.5 Error pages | Follow the theme's light or dark mode with square corners. Palette accents are after the beta. |
| 3.6 Split view and connection profiles | Not built. After the beta. |
| 3.7 to 3.9 Tor | Tor 16.0.4 bundled. Each site now gets its own circuit, with a circuit panel, New circuit for this site, New identity and the Onion-Location button. Written, reviewed, browser tests added. |
| 4.1 Malicious-site protection | Off, and the beta says so (decision 42). |
| 4.3 Windows setup | The setup command runs on a real build. The install test now reads the setup's own result. Not yet run on Windows. |
| 4.4 Linux AppImage | Built before. A new one from the 153.9 build is running. |
| 4.5 First run | Fixed in code, in the browser tests. |
| 4.7 Release draft | Written, waiting on evidence. |
| 4.8 Privacy audit | 600 second capture running. |
| 4.9 Accessibility audit | Automated audit passes (dark and light). The screen reader pass is the owner's, at the end. |

### What the first real test run found

The toolbar buttons (Burn, protection, settings, workspaces) and the first-run page did not appear because one Firefox module moved to a new address, and search did not work because one Firefox object no longer exists. Both mistakes were invisible until a built browser ran. They are fixed, and two new CI checks (`check-imports.py`, `check-services.py`) now catch these kinds of mistake before any build.

## At a glance

| Sprint | Name | Weeks | You get at the end | Public? |
|---|---|---|---|---|
| 1 | Foundation | 1 – 10 | A branded, private, buildable Firefox fork on Linux, Windows and macOS | No (internal alpha) |
| 2 | The interface | 11 – 20 | The Painz look and feel: tabs, sidebar, settings, themes, widgets | Technical preview for testers (Linux) |
| 3 | Privacy features | 21 – 30 | Fingerprint tiers, Burn, Tor window, and all the everyday screens | No (internal beta) |
| 4 | Distribution and trust | 31 – 40 | Installers, updater, website, audits round 1 | **Public beta** |
| 5 | Beta hardening | 41 – 50 | Compatibility, performance, security, languages, audits round 2 | Release candidate |
| 6 | Stable | 51 – 60 | External audit, signing, final verification | **1.0 stable** |

Older names in the design docs map like this: **M0 + M1 = Sprint 1**, **M2 = Sprints 2–3**, **M3 = Sprint 3**, **M4 = Sprint 4**. The old "beta in 22 weeks" figure had no buffer for testing, audits or distribution; this plan does.

---

> Update 2026-12-04: Sprint 2 starts only after the design lock (`DESIGN_LOCK.md`). After a go, Sprints 2 to 4 run without stopping until the public beta.
>
> Update 2026-12-04: the public beta now ships on Linux and Windows first, with macOS a few weeks later. See [`PLAN_TO_PUBLIC_BETA.md`](PLAN_TO_PUBLIC_BETA.md). Safe Browsing is turned off in the beta (decision 42), so milestone 4.1 becomes "off, and said plainly".

## Sprint 1: Foundation (weeks 1–10)
*Goal: a branded, private, buildable browser on three platforms.*

| # | Milestone | Done when |
|---|---|---|
| 1.1 | First green Linux CI build | A running browser archive comes out of GitHub Actions *(in progress)* |
| 1.2 | Spikes S2–S6 confirmed on a real build | Overlay, per-container proxy, per-site fingerprint override, Burn and native tabs all proven (source checks done; build tests pending) |
| 1.3 | Painz branding everywhere | A string scan finds no Firefox, Nightly or Mozilla product names or logos *(branding pack done, build-verified pending)* |
| 1.4 | Zero-telemetry layer verified | Fresh profile, 10 minutes idle: network capture shows nothing unexpected |
| 1.5 | Background connections removed | Remote Settings, captive portal, safe-browsing fetches and update pings are off or replaced |
| 1.6 | uBlock Origin bundled and pinned | Installed on first run with no store call; hash checked in CI |
| 1.7 | Local start page | New tab is our offline page, no remote content |
| 1.8 | Search engines | Mainstream list, plus the hidden onion group that appears only with the Tor setting |
| 1.9 | Windows build in CI | Hosted runner finishes inside the time limit (or a bigger runner is chosen) |
| 1.10 | macOS build in CI + **Sprint 1 review** | Apple Silicon build runs; privacy gate green on Linux; **internal alpha 0.1** |

## Sprint 2: The interface (weeks 11–20)
*Goal: it looks and feels like Painz. Mostly restyling Firefox's own UI.*

| # | Milestone | Done when |
|---|---|---|
| 2.1 | Design tokens and cut-corner system | Shared CSS in the browser chrome; focus rings drawn inside the shapes |
| 2.2 | Icon set | The angular icons replace Firefox's everywhere |
| 2.3 | Toolbar and address bar | Connection chip, shield, star, downloads button match the design |
| 2.4 | Tabs | Horizontal and vertical (Firefox's built-in vertical tabs, restyled), pinned, drag, hover preview |
| 2.5 | Sidebar and workspaces | Containers with a switcher and per-workspace connection |
| 2.6 | Widget library | Switch, dropdown, slider, colour picker, checkbox, radio, dialog, tooltip |
| 2.7 | Settings pages | Privacy, network, appearance, accessibility, search, workspaces, extensions |
| 2.8 | Theme engine | Eight palettes, accent and cut-size controls, share file |
| 2.9 | Status bar and command palette | Workspace tags, fp/net/trk segments, `Ctrl+K` |
| 2.10 | **Sprint 2 review** | Axe and keyboard pass on every new page; **internal alpha 0.2**; Linux technical preview for testers |

## Sprint 3: Privacy features (weeks 21–30)
*Goal: the things that make Painz different actually work.*

| # | Milestone | Done when |
|---|---|---|
| 3.1 | Shield panel and per-site fingerprint tiers | Standard / Strict / Tor-level, with a per-site override that survives restart |
| 3.2 | Burn | Button, dialog and shatter; an automated test proves nothing is left in the profile |
| 3.3 | Downloads, find, bookmarks, history | Restyled to match; bookmarks bar |
| 3.4 | Passwords and import | Login manager and import wizard restyled |
| 3.5 | Permission prompts and error pages | HTTPS, blocked, offline, certificate and crash pages in the new style |
| 3.6 | Split view and connection profiles | Restyled split view; per-workspace direct / proxy / VPN profiles |
| 3.7 | Tor daemon manager | Bundled, pinned tor starts and stops cleanly on all platforms |
| 3.8 | Tor window | Container routed through Tor; leaves no trace on disk |
| 3.9 | Tor interface | Circuit panel, New identity, Onion-Location, onion engines behind the setting |
| 3.10 | **Sprint 3 review** | Tor and DNS/WebRTC leak tests pass; Burn test passes; **internal beta 0.5** |

## Sprint 4: Distribution and trust (weeks 31–40)
*Goal: a stranger can safely get it, install it and trust it.*

| # | Milestone | Done when |
|---|---|---|
| 4.1 | Malicious-site protection | Replacement for Firefox's Google-backed lists (open item O1) decided and built |
| 4.2 | Updates | No signing (decision 48). The in-app updater checks Painz's own GitHub releases once a day or when asked, verifies the SHA-256 and installs only on a click. The setup updates in place, keeps the profile and puts the old version back if the swap fails (decision 54) |
| 4.3 | Windows packaging | MSIX for the Microsoft Store prepared; installer tested |
| 4.4 | macOS and Linux packaging | `.dmg`, AppImage and tarball, each with a checksum |
| 4.5 | First-run wizard | Import, privacy level, look, search engine |
| 4.6 | Website and docs live | GitHub Pages site, user docs, changelog |
| 4.7 | Release pipeline | Tag in, signed checksums and notes out |
| 4.8 | Privacy audit, round 1 | Network capture, leak suites, fingerprint tests; every claim in `design/WORDING.md` checked |
| 4.9 | Accessibility audit, round 1 | NVDA, Narrator, keyboard, zoom; findings fixed |
| 4.10 | **Sprint 4 review: public beta** | **Public pre-release 0.9** on all three platforms |

## Sprint 5: Beta hardening (weeks 41–50)
*Goal: real people use it and it holds up.*

| # | Milestone | Done when |
|---|---|---|
| 5.1 | Beta feedback triage | Issue pipeline running; crash and bug backlog under control |
| 5.2 | Web compatibility | Top sites, banking and streaming (Widevine stays opt-in) checked and fixed |
| 5.3 | Performance | Startup, memory and scrolling measured against Firefox; cut-corner rendering cost checked |
| 5.4 | Security review | Hardening flags, dependency pins, two or three ESR rebases done |
| 5.5 | Extensions | uBlock, Bitwarden and the top 20 add-ons verified |
| 5.6 | Languages | English plus two or three more; right-to-left layout checked |
| 5.7 | Accessibility audit, round 2 | High contrast, 400% zoom, JAWS, screen-magnifier checks |
| 5.8 | Upgrade testing | Profiles survive updates across versions |
| 5.9 | Support and funding | Docs, support routes, donation page live |
| 5.10 | **Sprint 5 review: release candidate** | **1.0-rc1**; no open blocker bugs |

## Sprint 6: Stable (weeks 51–60)
*Goal: ship 1.0 and be able to defend every claim.*

| # | Milestone | Done when |
|---|---|---|
| 6.1 | Release-candidate fixes | rc feedback closed |
| 6.2 | External security and privacy audit | An independent reviewer's findings fixed |
| 6.3 | Signing | Windows Store listing live; macOS and Linux signing if donations have funded it |
| 6.4 | Final accessibility pass | Written accessibility statement published |
| 6.5 | Reproducible builds and SBOM | Anyone can rebuild from source and compare checksums |
| 6.6 | Soak testing | Long-run memory and crash rate within targets |
| 6.7 | Final claim verification | Every public claim has its proof; wording audit re-signed |
| 6.8 | Launch assets | Site, store pages, social posts |
| 6.9 | **Release 1.0 stable** | Tagged, checksummed, announced |
| 6.10 | Post-launch plan | Support rota and the 1.1 roadmap (sync, optional local AI, tab groups) |

---

## How long, honestly

| Scenario | Per milestone | Per sprint | To stable 1.0 | What has to be true |
|---|---|---|---|---|
| Fast | about 4 days | 7 weeks | **about 42 weeks (10 months)** | Builds just work, few surprises, heavy AI-assisted coding |
| **Likely** | about 1 week | 10 weeks | **about 60 weeks (14 months)** | Normal surprises, one or two failed approaches |
| Slow | about 1.5 weeks | 15 weeks | **about 85 weeks (20 months)** | A major redesign (for example Tor routing) or part-time work |

**Public beta** lands at the end of Sprint 4: week 40 likely (month 9 to 10), week 28 fast, week 57 slow.

### What speeds it up
- Most of the UI is Firefox features we restyle, not rebuild. The spike checks already showed vertical tabs and split view are built in.
- Much of the code can be written with AI help, and I do this work continuously, including the CI waiting.

### What slows it down, and cannot be skipped
- Firefox builds take hours, and each failed attempt costs a half-day.
- Firefox security updates arrive every four weeks. Each rebase costs two or three days. Over 60 weeks that is about 15 rebases, already counted inside the sprints.
- Real-world testing (screen readers, Tor leaks, many websites) needs people and time. I can automate checks, but not NVDA on your machine.
- External steps: the Microsoft Store review, an independent security audit, and signing certificates (which depend on funding).
- Honesty gate: nothing is announced until its proof exists (`design/WORDING.md`).

### Where you can cut scope to ship sooner
In order, least painful first: split-view restyle (3.6), languages beyond English (5.6), macOS signing (6.3), the external audit (6.2, but then do not claim "audited"). **Do not cut:** accessibility audits, the privacy audit, update signing.

### Reviews you must do yourself
The sprint review gates need you for: the keyboard / NVDA / Narrator / zoom runs in [`design/TESTING.md`](../design/TESTING.md), and an approval at the end of each sprint.
