<p align="center">
  <img src="assets/readme/shots/start.webp" alt="Painz Browser on Linux: the local start page in the dark Fracture palette, with vertical tabs on the left and the status bar at the bottom. A real screenshot of the beta build." width="100%">
</p>

<h1 align="center">Painz Browser</h1>
<p align="center"><b>A browser that keeps quiet.</b><br>A free, open-source, private and accessible browser built on Firefox. Windows and Linux.</p>

<p align="center">
  <a href="https://p4inz-code.github.io/painz-browser/app.html"><img src="assets/readme/btn-design.svg" alt="Try the interactive design prototype" width="260"></a>
  <a href="docs/ROADMAP.md"><img src="assets/readme/btn-roadmap.svg" alt="Read the roadmap" width="260"></a>
  <a href="https://discord.gg/8UKt8s5FbW"><img src="assets/readme/btn-discord.svg" alt="Join the Discord" width="260"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-beta%20planned%2031%20Dec%202026-9b72ff?style=flat-square&labelColor=0d0a18" alt="Status: public beta planned for 31 December 2026">
  <img src="https://img.shields.io/badge/upstream-Firefox%20ESR%20153.9.0-7a6fa6?style=flat-square&labelColor=0d0a18" alt="Based on Firefox ESR 153.9.0">
  <a href="https://github.com/p4inz-code/painz-browser/stargazers"><img src="https://img.shields.io/github/stars/p4inz-code/painz-browser?style=flat-square&labelColor=0d0a18&color=4de1ff&label=stars" alt="Stars"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/p4inz-code/painz-browser?style=flat-square&labelColor=0d0a18&color=ffc857&label=license" alt="GPLv3 license"></a>
  <a href="https://github.com/p4inz-code/painz-browser/commits/main"><img src="https://img.shields.io/github/last-commit/p4inz-code/painz-browser?style=flat-square&labelColor=0d0a18&color=6ee7a8&label=last%20commit" alt="Last commit"></a>
</p>

<p align="center"><img src="assets/readme/divider.svg" width="70%" alt=""></p>

Most browsers ask you to trade something. Chrome learns what you do. Firefox is kinder but still collects by default. Tor Browser protects you well and is hard to live in. Painz tries to be the one you actually leave open all day: it sends nothing home, blocks trackers from the first launch, opens a separate Tor window when you ask for one, and works with a screen reader and a keyboard the way a browser should.

It is a fork of Firefox ESR, not a new engine. That means a mature engine, strong accessibility and security updates that keep arriving, with a small set of changes on top. The interface was designed as a clickable prototype first, then built into the browser.

There is no account, no cloud and no sponsored content. Painz is free software under the GPLv3 and is paid for by donations.

> Painz Browser has **no download yet**. The public beta is planned for 31 December 2026. The browser builds on GitHub Actions for Linux and Windows and its tests run there, but nothing here is released, and nothing in this repository should be installed yet.

<table>
<tr>
<td width="50%" align="center">
<sub>Painz settings</sub><br><br>
<img src="assets/readme/shots/settings.webp" alt="The Painz settings page with its sections for look, colours, tabs, privacy, Tor and updates" width="100%">
</td>
<td width="50%" align="center">
<sub>A Tor window, with its own circuit for each site</sub><br><br>
<img src="assets/readme/shots/tor.webp" alt="A Painz Tor window on torproject.org with its circuit panel open, listing the guard, middle and exit relays for this site, and the cyan Tor window badge in the status bar" width="100%">
</td>
</tr>
<tr>
<td width="50%" align="center">
<sub>Burn: choose what to erase, in one step</sub><br><br>
<img src="assets/readme/shots/burn.webp" alt="The Painz Burn dialog open over a web page" width="100%">
</td>
<td width="50%" align="center">
<sub>The light Bone palette on a real website</sub><br><br>
<img src="assets/readme/shots/site-light.webp" alt="Wikipedia open in Painz in the light Bone palette, with vertical tabs" width="100%">
</td>
</tr>
</table>

<sub>Real screenshots of the beta build on Linux, taken by <code>.github/workflows/screenshots.yml</code> on a virtual display with no window manager, so there is no window frame in them.</sub>

## Try the design

Run the interactive prototype on your own machine. Nothing is installed and nothing leaves your computer. The pages and search results in it are made up.

```
python design/serve.py
```

Then open http://localhost:5173. Press `Ctrl+K` for the command palette, `Alt+B` for Burn, and open Settings, Network and Tor to switch on the Tor window. The [brand sheet](design/screenshots/09-brand-sheet.png), the [website design](design/screenshots/10-website.png) and the [installer and first run](design/screenshots/11-installer.png) are in `design/prototype/` as well.

## Status

| Part | State |
|---|---|
| Firefox ESR 153.9 base | Builds as Painz for Linux and Windows on GitHub Actions |
| No telemetry | A ten minute idle capture of the build showed no Mozilla service and no telemetry. The only hosts were uBlock Origin's own filter lists |
| Tracker blocking | uBlock Origin is built in. The browser tests show known ad requests blocked |
| Tor window | In the browser tests it goes through Tor, opens onion addresses, refuses to load when tor is stopped, and gives each site its own circuit |
| Burn, themes, workspaces, settings | Built and tested in the browser, and used end to end by the five-person story test ([docs/STORY_TEST.md](docs/STORY_TEST.md)) |
| Updates | An in-app updater checks Painz's own releases once a day, checks each download's SHA-256 and installs only when you say so. It is new and has not yet moved one real release to the next |
| Windows setup | Built. On GitHub Actions it installs, checks every file against its SHA-256, passes Doctor and uninstalls without leaving anything in the places it looks |
| Downloads | None yet. The public beta is planned for 31 December 2026 |

## What makes Painz different

It combines three things that other browsers have one or two of.

Privacy comes first. There is no telemetry, and every build is checked with a ten minute capture to confirm it. uBlock Origin and strict tracking protection are on from the first launch. Fingerprint protection has three levels that you can lower for one site that breaks. A separate Tor window routes through the Tor network, and one Burn button closes everything and erases history, cookies and cache.

Accessibility is a requirement. Painz keeps everything Firefox already does for screen readers, keyboard use and high contrast. Everything added has to meet WCAG 2.2 AA, and every shortcut and menu works from the keyboard.

Durability comes from Firefox. Painz follows the ESR line, so security fixes keep arriving, and the changes on top are small enough to carry forward on every update.

## What it is not

Painz is not Tor Browser. Tor Browser's anonymity comes from millions of people looking identical. The Painz Tor window routes through Tor, but with far fewer users it cannot promise the same anonymity. If your safety depends on it, use Tor Browser.

Painz is not affiliated with or endorsed by Mozilla. Firefox is a trademark of Mozilla. See [TRADEMARK.md](TRADEMARK.md).

## How it is built

This repository holds only our changes: a patch series, a privacy configuration, branding and interface code. GitHub Actions downloads the official Firefox ESR source, checks its SHA-256, applies our changes and builds. The details are in the [technical overview](docs/TECHNICAL_OVERVIEW.md).

```
upstream/     the pinned Firefox version and its checksum
patches/      small patches to Firefox's own files
config/       privacy prefs and policies
ui/           our branding and interface code, copied into the Firefox tree
scripts/      fetch, verify, patch, overlay, brand, validate
design/       the interactive prototype, brand sheet, website and social cards
docs/         roadmap, plan, guides, handoffs
```

## Build from source

Full builds run on GitHub Actions because a Firefox build takes hours and a lot of disk. To check on your own machine that the patch series and the overlay apply to the pinned Firefox source (about 800 MB to download), use Git Bash on Windows or any Linux or macOS shell:

```
scripts/fetch-source.sh
scripts/apply-patches.sh
scripts/overlay-ui.sh
python scripts/validate.py
```

## Known limitations

Stated plainly. There is no download yet. Nothing is code signed, so Windows shows an "unknown publisher" warning the first time. There is no macOS build. The screen-reader and keyboard-only checks in [design/TESTING.md](design/TESTING.md) are done by a person on the beta draft, before it is published. The window frame Painz draws itself is checked on a real desktop, not on the build machines. Painz is desktop only, with no phone version planned.

## Roadmap

Painz is built in six sprints of ten milestones each. The living plan is in [docs/ROADMAP.md](docs/ROADMAP.md).

| Sprint | Name | Result |
|---|---|---|
| 1 | Foundation | A branded, private browser that builds for Linux and Windows. Done |
| 2 | The interface | The Painz look and feel. Done |
| 3 | Privacy features | Fingerprint levels, Burn and the Tor window. Done |
| 4 | Distribution and trust | Setup, the updater, the website and the public beta. In its last checks |
| 5 | Beta hardening | Compatibility, performance, security and languages |
| 6 | Stable | An outside audit and the 1.0 release |

<p align="center"><img src="assets/readme/divider.svg" width="70%" alt=""></p>

## Documentation

- [Roadmap](docs/ROADMAP.md): the 60 milestones and the time to a stable build
- [Plan](docs/PLAN.md): the decisions, the architecture and the risks
- [Technical overview](docs/TECHNICAL_OVERVIEW.md): how the pipeline and the prototype are put together
- [Agent guide](docs/AGENT_GUIDE.md): where the work is, what is held and what must not move
- [Releasing](docs/RELEASING.md): how a release is cut
- [Design notes](design/README.md): the prototype, the design language and the review gate
- [Wording rules](design/WORDING.md): every public claim and the proof it needs
- [Privacy](PRIVACY.md): what Painz will and will not do with your data
- [Security](SECURITY.md): how to report a problem
- [Third-party notices](THIRD_PARTY_NOTICES.md): licences for Firefox and other bundled parts
- [Changelog](CHANGELOG.md): what changed

## License

GPLv3, free forever. Contains code from Mozilla Firefox, used under the Mozilla Public License 2.0 (see [NOTICE](NOTICE)). The p4inz logo is a personal brand and is not covered by the GPL (see [TRADEMARK.md](TRADEMARK.md)).
Made by Atharva Patil | [P4inz](https://github.com/p4inz-code) | P4inz Interactive Labs, Navi Mumbai, India.

<p align="left">
  <a href="https://github.com/p4inz-code"><img src="https://img.shields.io/github/followers/p4inz-code?style=flat-square&color=9D7FFF&label=follow%20%40p4inz-code" alt="Follow p4inz-code on GitHub"></a>
</p>

---

<div align="center">

### Support my work

I make these tools on my own and keep them free. If one helped you, you can chip in. Any amount.

<a href="https://p4inz-code.github.io/donate/">Open the donation page</a>

<a href="https://buymeacoffee.com/p4inz"><img src="https://img.shields.io/badge/Buy%20me%20a%20coffee-p4inz-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy me a coffee"></a>

</div>

## More from P4inz Interactive Labs

- [Kanvaz](https://p4inz-code.github.io/kanvaz/): a free, offline reference board for VFX and 3D artists. Images, 3D models, video and notes on one canvas.
- [Kanvaz Mini](https://p4inz-code.github.io/kanvaz/guide/kanvaz-mini.html): a small reference window that stays on top.
- [OutlineDesk](https://p4inz-code.github.io/outlinedesk/): an offline production planner for animation, VFX and game studios.
- [Ropework](https://p4inz-code.github.io/ropework/): a calm version control client for studios that use Perforce Helix Core.
- [kinoz](https://atharvapatil.tech/kinoz/): a calm, offline media player for video, music, images and GIFs.
- [BeamDrop](https://p4inz-code.github.io/beamdrop/): send files to your phone or another computer over your own Wi-Fi, with no cloud.
- [Crossport](https://atharvapatil.tech/projects/crossport/): copy and move files between drives on Windows, review the plan first and check what landed.
- [TextRepairo](https://github.com/p4inz-code/TextRepairo): an offline text fixer that turns messy text into clear English with a local model.
- [Repose Vault](https://atharvapatil.tech/projects/repose-vault/): an airgapped desktop vault that makes no network calls.
- [MINK](https://p4inz-code.github.io/mink/): a programming language that compiles to one native Windows .exe.
- [Glint](https://atharvapatil.tech/projects/glint/): brightness and volume controls for Windows.
- [Project Ascent](https://p4inz-code.itch.io/project-ascent): a hard pixel-art platformer whose levels rebuild every time you die.

All projects are on [atharvapatil.tech/work](https://atharvapatil.tech/work/), the portfolio is [atharvapatil.tech](https://atharvapatil.tech/), the code is at [github.com/p4inz-code](https://github.com/p4inz-code) and email is [atharva.patil.cg@gmail.com](mailto:atharva.patil.cg@gmail.com).
