<h1 align="center">Painz Browser</h1>
<p align="center"><b>A private, accessible, long-lived web browser.</b><br>A Firefox ESR fork with zero telemetry, strong tracker blocking, an optional Tor window, and the accessibility Firefox already does well. Windows, macOS and Linux.</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPLv3-blue?style=flat-square" alt="GPLv3 license"></a>
  <img src="https://img.shields.io/badge/status-M0%3A%20build%20pipeline-orange?style=flat-square" alt="Status: M0, build pipeline">
  <img src="https://img.shields.io/badge/upstream-Firefox%20ESR%20153.8.0-lightgrey?style=flat-square" alt="Based on Firefox ESR 153.8.0">
</p>

> **Status: very early. There is no download yet.**
> Right now this repository holds the plan and the build pipeline (milestone M0). Nobody has built a Painz Browser binary yet. Everything below describes what it is being built to do, not what it does today. The [roadmap](ROADMAP.md) shows where things stand.

## What it's for

I want one browser that has three things the others only have one or two of:

- **Privacy like Brave and Tor.** No telemetry at all. Strict tracker blocking with uBlock Origin built in. Fingerprint protection in tiers. A private window that goes through Tor when you ask for it, and normal browsing the rest of the time.
- **Accessibility like Chrome.** It keeps everything Firefox already has for screen readers, keyboard use and high contrast, and anything I add has to meet WCAG 2.2 AA.
- **Durability like Firefox.** It follows Firefox ESR, so security fixes keep arriving and nothing is rewritten that doesn't need to be.

It is desktop only. There is no mobile version planned.

## How it's built

Painz Browser is not a new engine. This repository holds only my changes (a patch series, a privacy configuration, branding and a UI skin). GitHub Actions downloads the official Firefox ESR source, checks its SHA-256, applies the patches and builds. That keeps the repo small and keeps every update to a new Firefox release a small, reviewable change.

The full list of decisions, the milestones and the risks are in [PLAN.md](PLAN.md).

## What it is not

- It is **not** Tor Browser. Tor Browser's anonymity comes from millions of people looking identical. Painz Browser's Tor window routes through the Tor network, but with far fewer users it cannot promise the same anonymity. If your safety depends on it, use Tor Browser.
- It is **not** affiliated with or endorsed by Mozilla. Firefox is a trademark of Mozilla. See [TRADEMARK.md](TRADEMARK.md).

## Build it

Builds are meant to run on GitHub Actions, so they don't heat up your PC. See [.github/workflows/build.yml](.github/workflows/build.yml). A first green build hasn't happened yet.

To check that the patch series applies cleanly against the pinned Firefox source on your own machine (Git Bash on Windows, or Linux/macOS; about 800 MB download):

```
scripts/fetch-source.sh
scripts/apply-patches.sh
```

## Help

- Found a security problem? Report it privately, see [SECURITY.md](SECURITY.md).
- Want to contribute? See [CONTRIBUTING.md](CONTRIBUTING.md).
- What the browser will and won't send over the network: [PRIVACY.md](PRIVACY.md).

Created by [Atharva Patil](https://atharvapatil.tech) ([p4inz-code](https://github.com/p4inz-code)) at P4inz Interactive Labs. Free software under the GNU GPL v3. Contains code from Mozilla Firefox, used under the Mozilla Public License 2.0 (see [NOTICE](NOTICE)).
