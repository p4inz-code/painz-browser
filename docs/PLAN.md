# Painz Browser: project plan

> The milestone names M0 to M4 below are the original grouping. The current plan is six sprints of ten milestones in [ROADMAP.md](ROADMAP.md): M0 and M1 are Sprint 1, M2 is Sprints 2 and 3, M3 is Sprint 3, M4 is Sprint 4. The decisions, risks and open items in this file are still current.

Created by Atharva Patil (`p4inz-code`), P4inz Interactive Labs. Planned 2026-12-04 from a 40-question session.
This file is the source of truth for decisions. If a decision changes, change it here first.

**One line:** a Firefox ESR fork with Tor-grade privacy options, Chrome-grade accessibility and Firefox-grade durability. Desktop only. GPLv3. Zero telemetry.

## 1. The tie-breaker rule (Q39)

When two goals collide, this is the order:

1. Security (patched engine, sandbox, signed/checksummed updates)
2. Privacy (no telemetry, fingerprint resistance, tracker blocking, Tor)
3. Compatibility (sites keep working)
4. Looks

Example: a feature that needs a remote server loses to a feature that works offline. A fingerprint trick that breaks banking sites ships as an opt-in tier, not a default.

## 2. All 40 decisions

### Foundations
| # | Decision |
|---|---|
| Q1 | **Engine:** Firefox (Gecko) fork. Not Chromium, not Electron. |
| Q2 | **Platforms at launch:** Windows, Linux, macOS. macOS builds come from GitHub Actions. |
| Q3 | **Team:** solo, full-time. |
| Q4 | **Name/goal:** "Painz Browser". Personal use first, published publicly under **GPLv3**. |

### Privacy (Q5–Q8)
| # | Decision |
|---|---|
| Q5 | **Privacy model = Brave's model:** normal browsing by default, an opt-in Tor-routed private window, security at or near Brave level. |
| Q6 | **Three network modes:** Tor, normal, and custom (user proxy / VPN profile), switchable per window or container. |
| Q7 | **Blocking:** bundled uBlock Origin + Firefox Enhanced Tracking Protection set to Strict. |
| Q8 | **Telemetry: none.** Crash reports are manual and opt-in, only sent if the user chooses to send one. |

### Accessibility and UI (Q9–Q12)
| # | Decision |
|---|---|
| Q9 | **A11y:** keep Firefox's full accessibility stack. Our own UI must meet **WCAG 2.2 AA**. |
| Q10 | **UI:** reskin Firefox's UI with CSS/JS patches (the Zen / Floorp approach). Do not rewrite the frontend. |
| Q11 | **Layouts:** vertical tabs, workspaces/containers, split view, **and** classic horizontal tabs. User chooses. |
| Q12 | **Themes:** fully user-themeable. Light, dark and auto ship as built-ins. |

### Durability and security (Q13–Q16)
| # | Decision |
|---|---|
| Q13 | **Upstream:** track **Firefox ESR**. Rebase the patch series on every ESR point release. |
| Q14 | **Updates:** built-in updater, hosted on GitHub Releases, checksum-verified. |
| Q15 | **Hardening:** keep Firefox's sandbox and Fission site isolation, add hardening flags. |
| Q16 | **Safe browsing:** local-list protection, no browsed URL sent to a server. See open item O1. |

### Features (Q17–Q20)
| # | Decision |
|---|---|
| Q17 | **Extensions:** Firefox WebExtensions through AMO (Manifest V2 stays, so uBlock Origin works fully). |
| Q18 | **Sync:** self-hostable, end-to-end encrypted. **Later phase**, not in the first release. |
| Q19 | **Passwords:** Firefox's built-in local manager, hardened, with a master password. Bitwarden extension supported. |
| Q20 | **Search engines:** DuckDuckGo, Google and the usual mainstream ones are always listed. A few hidden and `.onion` engines exist but appear **only when the Onion/Tor setting is on**. |

### Build, patching, scope (Q21–Q24)
| # | Decision |
|---|---|
| Q21 | **Tor:** bundle the Tor daemon, used by "New Tor window" (a private window type). Onion-Location support, `.onion` resolution, circuit panel. |
| Q22 | **Builds:** **CI-first** on GitHub Actions so your PC isn't stressed. A local build stays possible (32 GB RAM, plenty of disk) but is not the normal loop. |
| Q23 | **Patching:** a patch series plus a `policies.json` / prefs layer (the LibreWolf way). Not a full fork of mozilla-unified. |
| Q24 | **AI:** none at first. Later and optional, **local-only**. |

### Web compatibility and user data (Q25–Q28)
| # | Decision |
|---|---|
| Q25 | **DRM:** Widevine is optional, **off** until the user turns it on. |
| Q26 | **Fingerprinting:** tiers **Standard / Strict / Tor-level**, with per-site overrides. |
| Q27 | **Data on close:** normal windows keep data, private and Tor windows leave no trace, a **Burn** button wipes everything. |
| Q28 | **First run:** custom installer and guided wizard (like your other apps) once the browser is beta-ready. Not part of M0–M3. |

### Quality and process (Q29–Q32)
| # | Decision |
|---|---|
| Q29 | **Privacy QA:** automated checks (EFF Cover Your Tracks, BrowserLeaks, Tor check, a leak-test suite) run in CI. |
| Q30 | **A11y QA:** automated axe checks on our UI in CI, plus manual NVDA and Narrator passes before each release. |
| Q31 | **Signing:** Windows ships through the **Microsoft Store**, which signs the package. macOS and Linux stay unsigned until a donor funds certificates. |
| Q32 | **Project:** public GitHub repo with Issues, Discussions and a roadmap board. |

### Sustainability and release (Q33–Q40)
| # | Decision |
|---|---|
| Q33 | **Funding:** donations only (GitHub Sponsors / Open Collective). No ads, no search-revenue deals. |
| Q34 | **Milestones:** M0 pipeline → M1 rebrand + debloat + privacy prefs → M2 UI → M3 Tor window → M4 beta. |
| Q35 | **Website:** static site on GitHub Pages: download, docs, privacy promise, changelog. |
| Q36 | **Legal docs:** plain-language privacy promise, GPLv3, trademark/branding notice, security disclosure policy. |
| Q37 | **Start page:** minimal and fully local: search box and shortcuts, no remote content. |
| Q38 | **Mobile:** never. Desktop only. |
| Q39 | **Priority order:** security, then privacy, then compatibility, then looks. |
| Q40 | **Next step:** this plan, the repo scaffold, the M0 pipeline. |

## 3. Architecture in one picture

```
Mozilla firefox-<ESR>.source.tar.xz   (pinned version + SHA-256 in upstream/)
        │  verified, unpacked in CI
        ▼
   patches/*.patch  (applied in order from patches/series)
        │
        ├── branding/painz/        icons, names, no Firefox trademarks
        ├── config/                policies.json, autoconfig prefs (the privacy layer)
        ├── ui/                    CSS/JS reskin: vertical tabs, themes, split view   (M2)
        └── tor/                   bundled Tor daemon + "New Tor window"               (M3)
        ▼
   mozconfig/<platform>.mozconfig → ./mach build → ./mach package
        ▼
   dist artifacts + SHA-256  →  GitHub Release  →  updater feed
```

The repo holds **only our changes**, never Mozilla's source. CI downloads the verified tarball each time. This keeps the repo small and makes every rebase a small, reviewable diff.

## 4. Milestones

Each milestone ends with something runnable and testable.

### M0: Build pipeline  *(scaffolded in this commit)*
- [x] Pin upstream: `upstream/VERSION`, `upstream/SHA256`.
- [x] `scripts/fetch-source.sh` downloads and **verifies** the tarball.
- [x] `scripts/apply-patches.sh` applies `patches/series` and fails loudly on any reject.
- [x] `.github/workflows/build.yml`: cheap **check** job on every push (fetch, verify, patch), **Linux build** on demand/tag.
- [ ] First green Linux build (needs a real run on GitHub, **not yet tested**).
- [ ] Windows build job (MozillaBuild toolchain on `windows-2022`).
- [ ] macOS build job (`macos-14`, Apple Silicon first).
- [ ] GPG-verify `SHA256SUMS.asc` against Mozilla's release key, not just SHA-256 over TLS.

### M1: Rebrand, debloat, privacy prefs
- Branding pack in `branding/painz/` (name, icons, about page, wordmark). **No Firefox marks.**
- Strip or disable: telemetry, Normandy/Shield studies, Pocket, sponsored tiles, Mozilla accounts promos, default-browser agent, remote new-tab content.
- Starter privacy layer in `config/` (policies + prefs), validated in `about:policies` and `about:config`.
- Bundle uBlock Origin, with the XPI pinned by hash. No AMO call at first run.
- Search engine list with the "Onion" group hidden behind its setting.
- Local start page (Q37).
- Privacy CI: leak-test suite against the built browser.

### M2: UI
- Vertical tabs, workspaces, split view, horizontal-tabs option.
- Theme engine: user themes, light/dark/auto, honour Windows High Contrast.
- axe checks on every new UI surface, NVDA/Narrator manual pass.

### M3: Tor window
- Bundle the Tor daemon per platform, hashed and pinned.
- "New Tor window": own container, no persistent storage, fingerprint tier = Tor-level.
- Onion-Location, `.onion` resolution, circuit info panel, New Identity.
- Hidden/onion search engines appear only when Onion mode is enabled.
- Leak tests: no DNS/WebRTC leaks outside the Tor circuit.

### M4: Beta
- Updater feed on GitHub Releases, checksum-verified.
- Custom installer and first-run wizard (Q28).
- Microsoft Store submission for Windows.
- Website on GitHub Pages. Docs. Known issues. Public announcement.

### Later (not in 1.0)
Self-hosted encrypted sync (Q18), local-only AI (Q24), code signing for macOS/Linux when donations allow.

## 5. Risks, in the order that can hurt you

1. Falling behind on security patches. A fork you don't rebase is a vulnerable browser. Mitigation: ESR only, a rebase every point release, patches kept small, CI that fails on any patch reject.
2. Build size on free runners. Firefox needs 30 GB+ of disk, free runners have ~14 GB visible. Mitigation: free runner disk, build in `/mnt`, `sccache`, 350-minute timeout, and fall back to a larger runner if the cold build won't fit.
3. Solo burnout. The scope is a team's worth of work. Mitigation: milestones that each stand on their own, and a hard rule to keep patches few. Prefer prefs/policies over patches, and patches over new code.
4. Fingerprint uniformity is a promise you can't keep alone. Tor Browser's anonymity comes from millions of users looking identical. With a small user base, Painz in "Tor-level" mode is *less* anonymous than Tor Browser. The honest claim is "resists fingerprinting", not "anonymous like Tor Browser". The docs must say so. For real anonymity, tell users to use Tor Browser.
5. Trademark. Firefox name and logos can't ship in a modified build. Branding must be complete before any public build.
6. Store terms vs GPLv3. Distribution through the Microsoft Store is under the Store's terms. You hold the copyright to your own code so you can do it, but read the terms before submitting.
7. Widevine. It's a proprietary Google binary, so it stays opt-in and off by default (Q25).

## 6. Open items (need a decision or research later)

- O1: Safe browsing without a server (Q16). Firefox's built-in Safe Browsing keeps hash-prefix lists on-device, but the lists come from Google, and a prefix match sends a lookup to Google. A *true* "no server contact" design needs our own list source or a fully local list (e.g. downloaded blocklists checked offline). M1 turns the remote download check off. A replacement list source is an M1 research task.
- O2: Update channel trust. The updater verifies a checksum served from the same place as the file, which only guards against corruption, not a compromised release. Add a signing key (offline) and verify a signature, not just a hash. M4 task.
- O3: Tor daemon source. Build `tor` from source in CI (best), or take Tor Project's expert bundle (faster). Decide in M3.
- O4: Sync server. Reuse Mozilla's open-source `syncserver`, or design our own. Decide when Q18 comes up.
- O5: Crash reports. Q8 says opt-in and user-initiated. M0 builds with the crash reporter off. M1 decides where reports would go (your own endpoint, or a local file the user attaches to a GitHub issue: the second needs no server).

## 6b. Decisions after the design phase (2026-12-04)
| # | Decision |
|---|---|
| D1 | **Builds:** try free GitHub runners first. Spike S1/S7 decides; fall back to a paid larger runner only if a cold build does not fit. |
| D2 | **Order after design freeze:** Week-1 spikes first (S1–S7 in `design/IMPLEMENTATION.md`), then M1 (privacy layer). |
| D3 | **Tor window:** container + proxy extension (per-container SOCKS to the bundled tor), verified in spike S3 before committing. Tor Browser-style patches are the fallback. |
| D4 | **Instagram:** start now as "Design preview" posts (cards in `design/social/`), linking to GitHub, never to a download. Follow `design/WORDING.md`. |
| D5 | **Implementation plan** lives in `design/IMPLEMENTATION.md` (feature map, spikes, milestones, estimates). About 22 weeks to a public beta after one week of spikes, range 4 to 8 months. |

## 7. Working agreements

- Pin and verify everything (as in kinoz): upstream version + SHA-256, Tor, uBlock XPI, GitHub Actions versions.
- No unverifiable claims. If the leak test isn't automated yet, the README says "not tested yet".
- Hard CI gates. A release job depends on the check job. No gate, no release.
- Security reports go private (GitHub advisories), as in your other projects.
- Every release lists a SHA-256 per file.
