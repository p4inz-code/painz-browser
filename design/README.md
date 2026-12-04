# Design: UI/UX prototype

**Rule:** nothing gets built (no Firefox build, no patches for the UI) until this prototype is complete, interactive, and has **passed review** below.

## Run it
No build step. From the repo root:

```
python -m http.server 5173 --directory design/prototype
```

Then open http://localhost:5173. It is plain HTML, CSS and JS in [prototype/](prototype/). Pages, results and trackers are fake. Nothing leaves your machine.

## What the prototype covers
| Area | Where to look |
|---|---|
| Vertical tabs, collapsible sidebar | default layout; collapse button bottom of sidebar |
| Classic horizontal tabs | menu > Switch tab layout, or `Alt+Shift+V` |
| Workspaces (separate cookies/logins, own connection) | workspace button above the tabs |
| Split view with draggable divider | split button in the toolbar, `Alt+S` |
| Protection panel: trackers blocked, per-site fingerprint level | shield button |
| Site broken by strong protection, and the per-site fix | open Northstar (bank) with Tor-level protection |
| Connection chip: Direct / Proxy / Tor | chip at the left of the address bar |
| Tor window with circuit panel, New circuit, New identity | Settings > Network & Tor > turn on, then New Tor window |
| Onion/hidden search engines gated behind the Onion setting | Settings > Search, before and after turning Onion on |
| Burn button with choices and confirmation | flame button, `Alt+B` |
| Local start page, privacy summary, zero telemetry | new tab |
| Theme editor: presets, accent, roundness, text size, density, share file | Settings > Appearance |
| Live WCAG contrast check on the accent colour | Settings > Appearance |
| Accessibility settings: reduce motion, dyslexia font, announcements, high contrast | Settings > Accessibility |
| Command palette | `Ctrl+K` |

## Not in the prototype yet
Tab drag-and-drop reordering, tab groups, downloads panel, find-in-page, reader mode, bookmarks UI, the installer/first-run wizard (planned for beta), extension popups beyond a list, and mobile (never planned).

## Accessibility review (done 2026-12-04, first pass)
Fixed: low-contrast control borders (WCAG 1.4.11), system "reduce motion" now respected, placeholder contrast, popups now have a dialog role, arrow keys work in menus, the "Quiet announcements" setting now works.

Still open (decide in review):
- Popup buttons do not yet expose `aria-expanded`.
- The address bar boundary against the toolbar is subtle (it relies on its fill, not a 3:1 border).
- Not tested with a real screen reader (NVDA / Narrator). This is required before "passed".
- Tab close buttons are not in the tab order (Delete key closes a tab instead).

## Design language (2026-12-04, "Fracture")
- **Logo:** the official p4inz logo (a shattered violet disc), in `brand/p4inz-logo-original.jpe`. The prototype uses `prototype/assets/logo.jpg`, cropped to a circle, plus `logo.png`, `favicon.png` and `favicon.ico` made from it. If `logo.jpg` is missing, the prototype falls back to a vector redraw (`logo.svg`).
- **Shape:** no rounded corners anywhere. Corners are cut at an angle (the "Cut size" setting, 0 to 16 px). Hairline edges, not shadows.
- **Icons:** one angular set with mitred joins, drawn for this project.
- **Fonts:** Bahnschrift (condensed display and headings), Segoe UI Variable (reading text), Cascadia Mono (labels and addresses). All ship with Windows, so nothing is downloaded. macOS and Linux fall back to system fonts. Before beta we bundle an open-licence font set so every platform looks the same (an M1 task).
- **No native controls:** switches, dropdowns, sliders, colour picker, checkboxes, radios, dialogs, tooltips and scrollbars are all custom. The only native elements left are plain text fields, which are styled, because replacing them would break accessibility and the system IME.
- **Motion:** a crack draws under the toolbar when a page loads, new tabs cut in from the side, pages reveal on a diagonal, and Burn shatters the logo into eight shards. Everything stops with "Reduce motion" or the system setting.
- **Tor identity:** cyan (the brand colour is violet), so a Tor window is unmistakable.

## Arch-style polish (2026-12-04, day 2)
- **Status bar** at the bottom, like polybar: numbered workspace tags (1 2 3), page title, then `fp` / `net` / `trk` / clock segments.
- **Fastfetch-style start panel** (`painz@browser`) with a palette strip, replacing the plain stat cards.
- **Terminal touches:** `❯` prompt in the address bar, numbered tabs, mono labels.
- **Palettes** in the Catppuccin Mocha, Gruvbox, Nord and Tokyo Night families, plus Fracture, Bone, Terminal and High contrast. Every palette is checked: text 4.5:1, control borders 3:1.
- **Contrast pass done:** found and fixed light-theme failures (accent text, red/amber/green status text, Tor cyan). All presets pass.
- **Dev server:** `python design/serve.py` serves with caching off (the plain `http.server` caused stale files).

## Fonts and restraint (day 2, after a "looks AI-made" critique)
- **One UI font:** `system-ui`, so each OS shows its own native font (Segoe UI Variable on Windows 11, SF Pro on macOS, the desktop font on Linux). No bundled display face. This is why real browsers look native.
- **Sentence case, normal spacing.** No uppercase, no tracked labels. Chrome text is 13px, like Chrome and Edge.
- **Mono only for code-like things:** the `painz@browser` panel, shortcut keys, tracker domains, theme file.
- **Removed decoration:** jagged section rules, `01 /` index labels, diamond bullets, the `❯` prompt, tab numbers, the wide wordmark.
- **Kept as identity:** the shattered-disc logo, cut corners (smaller now, 5px), crack loader, shatter-on-Burn, status bar.
- Fonts checked on Windows 11: Segoe UI Variable, Cascadia Mono and Bahnschrift are all present. Fonts for macOS/Linux are not yet checked.

## Status
Prototype v0.1 saved. Audit run: no native controls on any settings page, 11 flow checks pass, no console errors. Contrast pass done (day 2). Not yet done: a screen-reader pass (NVDA/Narrator) and 200% zoom check.

## Deliverables (all in `prototype/`, no build step)
| File | What it is |
|---|---|
| `index.html` | The browser prototype: tabs, workspaces, split view, Tor window, Burn, settings, theme editor, and the screens below |
| `screens.js` | Downloads, find in page, bookmarks and bookmarks bar, history, tab search, tab drag and hover preview, permission prompts, HTTPS / blocked / offline / certificate / crash pages, passwords, import |
| `brand.html` | Brand sheet: logo rules, colour, type, shape, icons, motion, voice |
| `setup.html` | Installer flow and first-run wizard |
| `site.html` | Website and download page (downloads disabled until a beta exists) |
| `social.html` | Instagram cards, 1080x1350. Open with `?c=1` to `?c=6` |
| `../social/painz-card-1..6.png` | The six cards exported as PNG |
| `motion.js` | Signature motion: start-up assembly, glint, drifting shards, menu stagger, Tor sweep, theme fade (all off with Reduce motion) |
| `../IMPLEMENTATION.md` | How the frozen design becomes a real browser: feature map, spikes, milestones, estimates |
| `../WORDING.md` | Every public claim and the proof it needs |
| `../TESTING.md` | Keyboard, NVDA, Narrator, zoom and contrast test script |

To re-export the cards (Windows, Edge installed), with the dev server running:
`msedge --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1080,1350 --virtual-time-budget=4000 --screenshot=card.png "http://localhost:5173/social.html?c=1"`

Error pages gallery: open the prototype and run "Error page gallery" from the command palette (`Ctrl+K`).

Not designed yet (deliberately later): tab groups, reader mode, the extension store, sync setup.

## Review gate: "design frozen"
Tick all of these before any building starts (M1). Items marked **you** need a person.

- [x] Core flows built and interactive (tabs, workspaces, split, Tor, Burn, settings, themes)
- [x] The screens a real browser needs: downloads, find, bookmarks, history, errors, permissions, passwords, import
- [x] Brand sheet, installer, first run, website and social cards designed
- [x] No native controls anywhere (automated scan: zero)
- [x] Contrast: all palettes pass (automated)
- [x] Wording audited against what can be proven (`WORDING.md`)
- [ ] **you** Keyboard-only run-through (`TESTING.md` section 1)
- [ ] **you** NVDA and Narrator run-through (section 2). The prototype cannot prove this alone
- [ ] **you** 200% / 400% zoom and High Contrast check (section 3)
- [ ] **you** You approve the look: "design is frozen, start M1"
