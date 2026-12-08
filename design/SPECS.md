# Design specs for the gaps

These close the gaps listed in `docs/DESIGN_LOCK.md`. Each one is a rule the build follows. The prototype shows the screens that exist. Where a screen is only described here, it is built from the same tokens in Sprint 2 and checked against this page.

## Context menus

Menus are drawn by Painz with the cut-corner shape. The same menu is reachable with the keyboard (`Shift+F10` or the menu key), and items have the same order as Firefox so muscle memory holds.

| Menu | Items, in order |
|---|---|
| Page | Back, Forward, Reload, then Save page as, Print, then Select all, View source, Inspect. |
| Link | Open in new tab, Open in new window, Open in Tor window (only with the Tor setting on), Copy link, Save link as. |
| Image | Open image in new tab, Copy image, Save image as, Copy image address. |
| Selected text | Copy, Search with the default engine, Open in Tor window search (Tor setting only). |
| Text field | Undo, Redo, Cut, Copy, Paste, Select all. |
| Tab | Reload, Duplicate, Pin, Move to workspace, Mute, Close, Close other tabs. |

Rules: no icon is needed to understand an item, the first item takes focus on open, `Esc` closes and returns focus to where it was, and a destructive item is never first.

## System dialogs

| Dialog | Decision |
|---|---|
| File open and save | The operating system's window stays only for now, as a temporary exception the owner approved in writing on 2026-12-05 (`P4INZ_RULES.md` rule 1). Painz builds its own file window to replace it. The plan is in `docs/DESIGN_RULES.md`. |
| Print | Firefox's own print preview, restyled with our tokens. |
| Authentication | Our own dialog, with the same buttons and wording rules as the error system. |
| Certificate problems | Our error page, not a dialog (see `docs/ERROR_SYSTEM.md`). |
| Open with | Our own dialog that lists handlers and never auto-runs a download. |
| Alerts and confirms from web pages | Our own dialog, with the page's origin shown, so a page cannot pass as the browser. |

## Window frame

The rules in `P4INZ_RULES.md` say a window frame must be ours too. What is ours today and what is not yet is listed in `docs/DESIGN_RULES.md`, under "What is not ours yet".

- Windows: Painz draws the title bar (tabs sit in it), with the system's minimise, maximise and close at the right in the system's order and size, so snap layouts keep working.
- macOS: the system's traffic lights at the left, tabs beside them. Full screen hides the bar until the pointer reaches the top.
- Linux: the title bar is drawn by Painz when the desktop does not draw one, and follows the desktop's setting when it does.
- A drag area of at least 24 px is always left free beside the tabs so the window can be moved.

## Reader view, PDF viewer and view-source

- Reader view uses the Painz text tokens and the user's text size, and has three themes that follow the palette.
- The PDF viewer is Firefox's own. Its toolbar gets our colours and focus rings. Nothing else is changed.
- View-source uses the monospace font and the dark or light palette.

## Extensions

The extensions page lists installed add-ons with a switch each, the version, and where it came from. uBlock Origin is marked as bundled. The toolbar menu for extensions is a list with names and a pin option. Adding an extension from the add-on site is allowed, and the page says that updates for add-ons are off (the privacy layer), so a new version means installing it again.

## Forced colours and high contrast

When the system asks for forced colours, Painz uses `forced-colors` rules: borders are drawn with the system's `CanvasText`, focus rings with `Highlight`, and the cut corners stay because they are shape, not colour. Nothing depends on colour alone: states use a mark and a word as well.

## Zoom and small windows

- At 200% zoom every control is still reachable without scrolling the toolbar sideways.
- At 400% zoom (a viewport about 320 px wide) the toolbar drops to two rows, the sidebar becomes a drawer opened from a button, and text never clips.
- The minimum window is 480 by 360 px.
- Controls are at least 24 by 24 CSS px and primary targets are 32 px or more.

## Right-to-left

The chrome mirrors: tabs, sidebar, back and forward, and the progress direction. Icons that mean direction (arrows) mirror. The logo, numbers and code do not. Corners that are cut at the top left on the left-to-right layout are cut at the top right. A mirrored prototype pass is part of Sprint 5.6.

## Motion

| Name | Length | What it answers |
|---|---|---|
| popIn | 150 to 160 ms | A popup or menu opening. |
| itemIn | 200 ms, staggered by 15 ms | Items in a popup appearing in order. |
| tabMark | 240 ms | A tab becoming active. |
| modalIn | 250 ms | A dialog opening. |
| toastIn | 220 ms | A message appearing. |
| fade | 180 ms | A screen or panel changing. |
| theme fade | 300 ms | The palette changing. |
| crack and shard | 750 ms and 950 ms | Burn running. The one expressive moment. |
| scanning | 900 ms, repeating | A check in progress in setup. Stops when the result arrives. |

Every animation stops when Reduce motion is on or the system asks for less motion. Nothing moves on its own without an action or a task in progress.

## Icons

One set of 24 px line icons with a 2 px stroke and cut corners, in `currentColor`. A sheet lists every icon with its name and the label a screen reader reads. Icons never carry meaning alone: each has a text label or an accessible name. The Sprint 2.2 scan checks that no Mozilla icon is left.

## Privacy pages

- About Painz: version, Firefox ESR version, licence, source link, and the line "Not as anonymous as Tor Browser".
- Safe Browsing notice: "Malicious-site protection is off. Painz does not ask any company whether a site is dangerous, so nothing about the sites you visit is sent for that. It also means it will not warn you about a phishing page. uBlock Origin's lists cover part of that." Shown in Privacy and Security and on the first run.
- Crash report preview: when a tab crashes, the page shows what a report would contain and nothing is sent unless the person presses Send. Nothing is sent in the beta because there is no server (open item O5).

## Sync and accounts

There is none in 1.0. The Sync section is removed, the account button is not shown, and the wording says "no account needed" only because it is true. Revisit after 1.0 (open item O4).
