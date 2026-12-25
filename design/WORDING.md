# Wording audit

Every claim the product, website or social posts make, and what has to be true before it ships. "Design target" means the prototype says it but nothing has been built or tested yet. **No claim goes on a public post as fact until its proof exists.**

| Claim (where it appears) | Status | Proof needed before it is stated as fact |
|---|---|---|
| "No telemetry. 0 requests, ever." (start page, site, card 2) | **Proven on the 153.9 build, with a disclosure** | The 600 second capture of smoke run 51342028007 (2026-12-23) passed the privacy gate: no Mozilla service was contacted. uBlock Origin did fetch its filter lists, so "0 requests, ever" is not true and must not be used. Say "no telemetry" and name the uBlock Origin hosts next to it. Every release candidate repeats the capture. |
| "uBlock Origin updates its own filter lists" (settings, privacy page, release notes) | **True now, must be disclosed** | The smoke run of 2026-12-04 saw uBlock Origin fetch its lists from ublockorigin.pages.dev, ublockorigin.github.io, cdn.jsdelivr.net, publicsuffix.org, pgl.yoyo.org and curbengh.github.io. That is the extension, not Painz, and it is needed for blocking to stay current. Say so wherever "no telemetry" is claimed, and list the hosts in the release notes. |
| "Installs for your user only, no administrator rights" (setup, beta guide) | Design target | `installer-test.yml` installs on a clean Windows runner as a normal user and the result is published. |
| "Painz checks its own release page once a day. It never installs an update without your click" (settings, privacy page, beta guide) | True by design, **not yet proven in a capture**. Unit tests cover the rules | The check runs only after first run and only when the switch is on; a download is kept only when its SHA-256 matches. Proof needed: a capture after first run that shows only `api.github.com` and the release download hosts. Add-ons still do not update by themselves (`ExtensionUpdate` is off). Never say "no automatic updates" again. |
| "Trackers blocked by default" (site, shield panel) | Design target | uBlock Origin bundled and enabled; test page shows blocked requests. |
| "Resists fingerprinting" (site, settings) | Design target | EFF Cover Your Tracks and BrowserLeaks run in CI per tier. Say "resists", never "prevents" or "anonymous". |
| "Tor window routes through three relays" (Tor window, card 4) | Design target | Tor daemon bundled and pinned; check.torproject.org passes; DNS and WebRTC leak tests pass in Tor windows. |
| "Not as anonymous as Tor Browser" (site FAQ, README) | **True now** | Keep it. It is the honest line and protects users. |
| "Burn erases tabs, history, cookies and cache" (Burn dialog, card 3) | Design target | Automated test: after Burn, profile folder has none of the four. State what Burn does **not** erase (passwords, bookmarks, settings). Does not wipe data from disk forensically. |
| "Malicious-site protection is off" (settings, beta guide, error page) | **Decided (decision 42)** | Firefox's built-in Safe Browsing contacts Google to fetch lists and to confirm matches. Until we ship our own list source, do not say "no address is sent anywhere". The prototype now says only "list stored on your device". |
| "Interface text meets WCAG 2.2 AA" (site, card 5) | Partly verified | Contrast: verified by script for all palettes. Screen reader (NVDA/Narrator) pass: **not done**. Say "built to" until it is done and recorded. Never claim web pages are accessible. |
| "Free software, GPLv3" (everywhere) | True | LICENSE in the repo. The p4inz logo is excluded (TRADEMARK.md). |
| "Built on Firefox ESR" (site, README) | True by plan | Pinned in `upstream/VERSION`; each release states the exact version. |
| "Every release lists a checksum for every file" (site) | Design target | Release workflow publishes `.sha256` files (M4). |
| "No ads, no search deals, funded by donations" (site, card 6) | A decision, not a fact | Keep true by never signing a search deal. Review annually. |
| "Desktop only" | A decision | Stated so nobody waits for a phone app. |
| "Downloads open when the beta is ready" (site) | True now | No build exists. Do not show active download buttons until a signed or checksummed beta exists. |

## Numbers and results: only what was measured

Every number or result that Painz shows (sizes, counts, "files match", "no leftovers", trackers blocked) has to come from something the product measured. Never print a result that was not checked. If a value is not known, show nothing or say it is not known.

In design previews and screenshots, example values are allowed only when they are labelled "Example". The prototype labels them (a tag on the setup screens, a note in the shield panel and the start-page panel). Marketing, social cards and the website never show invented statistics. The only numbers they may show are design facts that are true by construction, such as "ten milestones per sprint".

The real setup, Doctor and uninstaller must follow the same rule. An uninstall receipt lists what setup checked after removing, and prints "none left" only for places it actually looked at.

## Words to avoid in all posts
"Military-grade", "unhackable", "100% private", "100% anonymous", "bulletproof", "completely secure", "stops all tracking". Use: "blocks trackers", "resists fingerprinting", "private by default", "no telemetry".

## Required on every public post (until a release exists)
- The words **Design preview** (the cards already carry this tag).
- No "download" call to action. Point to the GitHub repo instead.

## Required on every post that shows the logo
- It is the p4inz logo. Do not let others reuse it for forks (see TRADEMARK.md).
