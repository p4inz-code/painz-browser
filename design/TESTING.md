# Design test script

Run this before the design is signed off, and again after any big change. Record the date, tester and result at the bottom. Open the prototype at http://localhost:5173 (`python design/serve.py`).

## 1. Keyboard only, no mouse (10 minutes)
Unplug or ignore the mouse. Everything below must be possible.
1. Press **Tab**: focus moves in a logical order (skip link, title bar, toolbar, tabs, page, status bar). A focus ring is always visible.
2. Ctrl+L or **Alt+L**: type `wiki.example`, **Enter**. The page loads.
3. Alt+T opens a tab. **Alt+W** closes it. **Alt+A** searches tabs and **Enter** jumps.
4. On a tab: **arrow keys** move between tabs, **Delete** closes one, **Shift+F10** opens its menu.
5. Ctrl+F find: type a word, **Enter** next, **Shift+Enter** previous, **Esc** closes.
6. Alt+D bookmarks the page. **Ctrl+Shift+O** opens bookmarks.
7. Ctrl+K palette: run "Settings: Appearance". Change theme with a dropdown (**Enter**, arrows, **Enter**). Move a slider with arrow keys.
8. Alt+B opens Burn. **Tab** to Cancel. **Esc** closes. Focus returns to where it was.
9. Open the main menu. **Arrow keys** move; **Esc** closes and returns focus.
10. Open a permission prompt (wiki: "Show bike shops near me"). It is reachable and answerable by keyboard.

**Focus ring check:** on every kind of control (button, tab, card, switch, dropdown, text field) the ring must be clearly visible. Cut-corner shapes can clip a ring drawn outside them; this was found and fixed on 2026-12-04, so re-check after any style change.

Pass if: nothing needs the mouse, focus is never lost or trapped (except inside open dialogs, where it must be trapped and restored), and every control has a name.

## 2. Screen reader: NVDA and Narrator (20 minutes)
Start the reader, then:
1. Page title is announced on load. The "Skip to page content" link works.
2. Toolbar buttons are announced with names (Back, Reload, Protection panel with tracker count, Burn…).
3. Tabs are announced as tabs with selected state. Switching a tab announces the new title.
4. Open the shield panel and the connection panel: announced as dialogs with a name.
5. Switches say "on/off". Sliders say their value and range. Radio groups say "1 of 3".
6. Download progress is announced when it completes ("Downloaded …").
7. Find bar announces "3 of 12" or "No results".
8. HTTPS, blocked and crash pages: heading, explanation and the main button are read in order. "Advanced" says expanded/collapsed.
9. Form errors (empty master password) are announced ("Required").
10. Burn dialog: title, checkboxes with names, buttons.

Record anything unnamed, mislabelled or silent. **This is the main thing the prototype cannot prove by itself.**

## 3. Zoom and size (5 minutes)
- Browser zoom **200%** and **400%** on the prototype: no overlap, no text cut off, everything reachable (scroll is OK).
- Narrow window (about 600 px): the sidebar and toolbar degrade cleanly.
- Windows **High Contrast** theme and **Reduce motion** on: nothing relies on colour alone; animations stop.
- Text size slider 12 to 20 px: layout holds.

## 4. Contrast, automated (1 minute)
In the browser console on index.html run the contrast block from `design/README.md` history, or reload with the dev server and run `contrastAudit()` if present. Expected: every text pair ≥ 4.5:1, every control border ≥ 3:1, in all 8 palettes and light/dark/high-contrast.

## 5. Honesty read-through (5 minutes)
Read every screen and post against `WORDING.md`. Anything that claims more than it can prove is rewritten.

## 6. On the real browser, after a build (30 minutes, Windows)
The automated suites cover what a machine can see (see `docs/PROOF_MATRIX.md`). This part is only for a person.
1. Install with the setup from the draft release. Note what SmartScreen says. Start Painz.
2. Press `Alt+B`, then `Ctrl+K`. Both windows open, both close with `Esc`, and focus returns to the page.
3. Open Painz settings from the toolbar. Change the palette, the accent (type a hex value), the corner cut with the arrow keys, the text size and the tab options. Each change shows in the window at once.
4. Open the protection button on a site, change the level, reload. Check the status bar text matches.
5. Open Workspaces, add one, open a tab in it, sign in to a site in one workspace and check the other is signed out.
6. With NVDA, then Narrator: go through the toolbar buttons, the Burn window, the settings page and the first-run page. Every control has a name and a role, and the selected tab is announced.
7. Zoom to 200% and 400%. Nothing is cut off and the toolbar stays usable.
8. Uninstall from Apps and features. Read the screen that says what was removed, then look in the install folder, `%LOCALAPPDATA%` and the registry yourself.

## Result log
| Date | Tester | Keyboard | NVDA | Narrator | Zoom | Notes |
|---|---|---|---|---|---|---|
| (not run yet) | | | | | | |
