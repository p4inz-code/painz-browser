<p align="center">
  <img src="assets/readme/hero.png" alt="Painz Browser: the start page, a vertical tab sidebar, a bookmarks bar, a status bar and a shattered violet disc logo, in the dark Fracture theme" width="100%">
</p>

<h1 align="center">Painz Browser</h1>
<p align="center"><b>A browser that keeps quiet.</b><br>A free, open-source, private and accessible browser built on Firefox. Windows, macOS and Linux.</p>

<p align="center">
  <a href="https://p4inz-code.github.io/painz-browser/app.html"><img src="assets/readme/btn-design.svg" alt="Try the interactive design prototype" width="260"></a>
  <a href="docs/ROADMAP.md"><img src="assets/readme/btn-roadmap.svg" alt="Read the roadmap" width="260"></a>
  <a href="https://discord.gg/8UKt8s5FbW"><img src="assets/readme/btn-discord.svg" alt="Join the Discord" width="260"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-pre--release%20%C2%B7%20sprint%201%20of%206-9b72ff?style=flat-square&labelColor=0d0a18" alt="Status: pre-release, sprint 1 of 6">
  <img src="https://img.shields.io/badge/upstream-Firefox%20ESR%20153.8.0-7a6fa6?style=flat-square&labelColor=0d0a18" alt="Based on Firefox ESR 153.8.0">
  <a href="https://github.com/p4inz-code/painz-browser/stargazers"><img src="https://img.shields.io/github/stars/p4inz-code/painz-browser?style=flat-square&labelColor=0d0a18&color=4de1ff&label=stars" alt="Stars"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/p4inz-code/painz-browser?style=flat-square&labelColor=0d0a18&color=ffc857&label=license" alt="GPLv3 license"></a>
  <a href="https://github.com/p4inz-code/painz-browser/commits/main"><img src="https://img.shields.io/github/last-commit/p4inz-code/painz-browser?style=flat-square&labelColor=0d0a18&color=6ee7a8&label=last%20commit" alt="Last commit"></a>
</p>

<p align="center"><img src="assets/readme/divider.svg" width="70%" alt=""></p>

Most browsers ask you to trade something. Chrome learns what you do. Firefox is kinder but still collects by default. Tor Browser protects you well and is hard to live in. Painz tries to be the one you actually leave open all day: it sends nothing home, blocks trackers from the first launch, opens a separate Tor window when you ask for one, and works with a screen reader and a keyboard the way a browser should.

It is a fork of Firefox ESR, not a new engine. That means a mature engine, strong accessibility and security updates that keep arriving, with a small set of changes on top. The interface has been designed and built as a clickable prototype first, so every screen is settled before the engine work reaches it.

There is no account, no cloud and no sponsored content. Painz is free software under the GPLv3 and is paid for by donations.

> Painz Browser is in development and **has no download yet**. The interface is designed as a clickable prototype, and the Firefox-based browser is being built on GitHub Actions: a Linux and a Windows build have compiled as Painz, and the interface, Burn, the Tor window, the theme engine and the setup are written but not yet proven in a running build. Please do not install anything from this repository yet.

<p align="center">
  <img src="design/social/contact-sheet.png" alt="Six Painz Browser cards: a browser that keeps quiet, zero telemetry, one button and everything gone, Tor when you want it, made for everyone, free software paid for by donations. Design preview cards." width="100%">
</p>

<table>
<tr>
<td width="50%" align="center">
<sub>Privacy settings</sub><br><br>
<img src="design/prototype/assets/shots/settings.webp" alt="Painz privacy settings with three fingerprint protection levels" width="100%">
</td>
<td width="50%" align="center">
<sub>The Tor window, in its own colour</sub><br><br>
<img src="design/prototype/assets/shots/tor.webp" alt="A Painz Tor window in cyan showing an onion site" width="100%">
</td>
</tr>
<tr>
<td width="50%" align="center">
<sub>On a page that looks like the real web</sub><br><br>
<img src="design/prototype/assets/shots/site-daily-planet.webp" alt="A demo news website open in Painz with vertical tabs and the protection button" width="100%">
</td>
<td width="50%" align="center">
<sub>Burn: erase it all in one step</sub><br><br>
<img src="design/prototype/assets/shots/burn.webp" alt="Painz Burn dialog listing tabs, history, cookies and cache" width="100%">
</td>
</tr>
<tr>
<td width="50%" align="center">
<sub>A light palette, Bone</sub><br><br>
<img src="design/prototype/assets/shots/light.webp" alt="Painz in the light Bone palette on a wiki article" width="100%">
</td>
<td width="50%" align="center">
<sub>Mocha theme on a web page</sub><br><br>
<img src="design/prototype/assets/shots/mocha.webp" alt="Painz in the Mocha palette on a shop page" width="100%">
</td>
</tr>
</table>

## Try the design

Run the interactive prototype on your own machine. Nothing is installed and nothing leaves your computer. The pages and search results in it are made up.

```
python design/serve.py
```

Then open http://localhost:5173. Press `Ctrl+K` for the command palette, `Alt+B` for Burn, and open Settings, Network and Tor to switch on the Tor window. The [brand sheet](design/screenshots/09-brand-sheet.png), the [website design](design/screenshots/10-website.png) and the [installer and first run](design/screenshots/11-installer.png) are in `design/prototype/` as well.

## Status

| Part | State |
|---|---|
| Interface design | Finished as an interactive prototype |
| Build pipeline | Works: fetch, verify, patch, overlay. The first full Linux build is being proven |
| Privacy layer | Written and checked against the real Firefox source. Not yet run in a built browser |
| Branding | Generated from the logo. Not yet seen in a built browser |
| Tor window, Burn, fingerprint levels | Designed, not built (Sprint 3) |
| Downloads | None. There is no release |

## What makes Painz different

It combines three things that other browsers have one or two of.

Privacy comes first. There is no telemetry at all, and the build is checked to confirm it. uBlock Origin and strict tracking protection are on from the first launch. Fingerprint protection has three levels that you can lower for one site that breaks. A separate Tor window routes through the Tor network, and one Burn button closes everything and erases history, cookies and cache.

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

Stated plainly. There is no download. No full build has finished yet. Nothing has run inside a built browser, so every privacy claim is a design target until its test exists (the list is in [design/WORDING.md](design/WORDING.md)). The screen-reader, keyboard-only and zoom checks in [design/TESTING.md](design/TESTING.md) are not done. Windows and macOS builds have not been tried. Painz is desktop only, with no phone version planned.

## Roadmap

Painz is built in six sprints of ten milestones each, about one milestone a week. The honest estimate to a stable 1.0 is about 60 weeks, with a public beta around week 40. The living plan is in [docs/ROADMAP.md](docs/ROADMAP.md).

| Sprint | Name | Result |
|---|---|---|
| 1 | Foundation | A branded, private, buildable browser on three platforms (in progress) |
| 2 | The interface | The Painz look and feel |
| 3 | Privacy features | Fingerprint levels, Burn and the Tor window |
| 4 | Distribution and trust | Installers, updater, website and the public beta |
| 5 | Beta hardening | Compatibility, performance, security and languages |
| 6 | Stable | An outside audit, signing and the 1.0 release |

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

## Related projects

Same author, same approach, nearby problems:

- [Kanvaz](https://github.com/p4inz-code/kanvaz): a free, offline reference board for VFX and 3D artists
- [kinoz](https://github.com/p4inz-code/kinoz): a calm, offline media player
- [Mink](https://github.com/p4inz-code/mink): a programming language that compiles to one Windows executable
- [Repose Vault](https://github.com/p4inz-code/repose-vault): an airgapped desktop vault with no network calls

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

## More from P4INZ

- [Kanvaz](https://atharvapatil.tech/kanvaz/): Your references, connected.
- [BeamDrop](https://atharvapatil.tech/beamdrop/): Send files to your phone over your own Wi-Fi.
- [MINK](https://atharvapatil.tech/projects/mink/): A programming language that compiles to one native Windows .exe.
- [Project Ascent](https://atharvapatil.tech/ascent/): A climber, a rotten tower, and levels that re-roll every time you die.

All projects are on [atharvapatil.tech/work](https://atharvapatil.tech/work/), the portfolio is [atharvapatil.tech](https://atharvapatil.tech/), the code is at [github.com/p4inz-code](https://github.com/p4inz-code) and email is [atharva.patil.cg@gmail.com](mailto:atharva.patil.cg@gmail.com).
