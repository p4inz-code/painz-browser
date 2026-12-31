# Proof matrix

For each public claim in `design/WORDING.md`, the check that proves it, whether that check exists, and whether it has passed. A claim moves from "design target" to fact only when its row says "passed" with a link to the run. This page is updated when a check is added or run.

Last updated 2026-12-23.

| Claim | Check | Exists | Passed |
|---|---|---|---|
| No telemetry, no Mozilla background requests | `smoke.yml` with a ten minute idle run, then `scripts/check-capture.py` against `config/allowed-hosts.txt` | Yes | Passed on Painz 153.9.0 (smoke run 51342028007, 600 s idle, 2026-12-23): only uBlock Origin list hosts, plus two names on the allow list that are log text, not connections. |
| uBlock Origin is installed | `smoke.yml` lists the profile's add-ons | Yes | Yes, seen installed and active in a run on 2026-12-04. |
| Trackers are blocked | `browser-tests.yml`: two known ad requests made by a page must show in uBlock Origin's own logger with a blocking filter, while a neutral site loads | Yes | Passed on ESR 153.9: `browser-tests` run 51389078543, both requests blocked (`||doubleclick.net^`, `||pagead2.googlesyndication.com^`) |
| Resists fingerprinting | EFF Cover Your Tracks and BrowserLeaks results per level, driven from CI | No | No |
| Tor window routes through Tor, and fails closed | `browser-tests.yml`: opens a Tor window, asks check.torproject.org, then stops tor and checks the container cannot connect directly. `tests/browser/tor.py` also reads a network capture for DNS and server names, and tests WebRTC with STUN servers, circuits, New identity, a killed tor, a restart and what stays on the computer. `tests/browser/tortabs.py` does the same for Tor tabs in ordinary windows | Partly | Not run |
| Burn erases tabs, history, cookies and cache | `browser-tests.yml`: sets a cookie, runs Burn, counts what is left (tabs are not counted yet) | Partly | Not run |
| Setup installs for one user with no administrator rights | `installer-test.yml` on a Windows runner | Yes | Not run |
| Uninstall leaves nothing, and says what it looked at | `installer-test.yml` scan after uninstall | Yes | Not run |
| Every release file has a checksum | The build workflows write a `.sha256` file for every artifact | Yes | Yes for the Linux archive on 2026-12-04. |
| Interface text meets contrast rules | The contrast script on every palette (prototype), a unit test of all eight palettes in the theme engine, and axe-core in `a11y.yml` | Yes | Palettes: yes (unit test, 2026-12-05). Pages: axe found no serious fault in dark or light after one fix. The real browser window is not measured. |
| Works with a screen reader | The manual run in `design/TESTING.md` with NVDA and Narrator | Yes (manual) | Not done. Automated axe rules pass on Painz's pages. |
| The Painz interface works in a built browser (theme, status bar, buttons, first run, workspaces, Painz pages) | `browser-tests.yml` | Yes | Not run on a build that has it yet |
| Built on Firefox ESR 153.8 | `upstream/VERSION`, `upstream/SHA256`, the verified fetch in every build | Yes | Yes |
| Updates only from Painz's own release page, installed only on a click | Unit tests for the updater's rules (`scripts/test-painz.mjs`); a capture after first run showing only `api.github.com` and the release download hosts | Partly: the unit tests exist and pass | Not run: the capture after first run. The old 600 s capture showed no update request because the check waits for first run. |

## How to add a row

Name the claim as it appears on the site or in a post, name the job or script that proves it, and say plainly if the job does not exist yet. Never mark "Passed" from memory: link the run.
