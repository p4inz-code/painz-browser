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

## Review gate: "prototype passed"
Tick all of these before any building starts:

- [ ] Every flow in the table above feels right to you.
- [ ] Vertical and horizontal layouts both look finished.
- [ ] Dark, light, high-contrast and at least two custom themes look right.
- [ ] Keyboard-only run-through works (tabs, address bar, menus, dialogs, settings).
- [ ] NVDA or Narrator run-through done on the key flows.
- [ ] 200% zoom: nothing is cut off or overlaps.
- [ ] Tor window and Burn wording is honest about what they do and do not protect.
- [ ] The brand name, logo and accent colour are decided (replaces the placeholder "P").
- [ ] You approve: "design is frozen, start M1".
