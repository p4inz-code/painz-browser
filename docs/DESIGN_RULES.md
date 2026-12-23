# Painz design rules

Written 2026-12-08 for Painz Browser 0.1 (design preview). This is the project's own design language, as `P4INZ_RULES.md` rule 2 requires. A design that could have come from a template is rejected and redone. The checks that can be automated are in `scripts/design-audit.py` and `scripts/validate.py`.

## The idea

Painz is built around one picture: a disc that has shattered and holds together. Everything that belongs to the product comes from that picture: cut corners, thin crack lines, a single bright mark where something is active. Nothing is soft, glossy or lit from inside.

## The parts that are ours

| Part | What it looks like | Where it is used |
|---|---|---|
| Cut corner | One or two corners of a shape are cut at an angle. Never rounded. The size is a setting (0 to 16 px). | Buttons, fields, cards, tabs, dialogs, switches |
| Crack line | A thin drawn line that breaks and resumes, like a fracture. | Progress in setup, Doctor and uninstall, and the one shatter in Burn |
| Accent mark | A 2 px line in the accent colour on the edge of the active thing. Its position is a setting. | The selected tab, the active menu item, the focused choice tile |
| Tick scale | Quiet monospace numbers and labels that line up in columns, with tabular figures. | The status bar, the setup receipt, the contrast table |
| Settle motion | Short, one direction, ending with no overshoot. 150 to 250 ms. | Popups, dialogs, tab changes |
| Own icon set | 24 unit grid, 2 unit stroke, mitered joins, square caps. Drawn here, not taken from a pack. | Every icon in the browser and the pages |
| Palette words | A state always has a word as well as a colour. | Pass, Below the minimum, Off, locked, On |

## Never

These are the marks of a template or a code generator. They are banned in the browser, the pages, the website and the previews:

- rounded corners, pill buttons, and any `border-radius` above zero;
- frosted glass, glow, drop shadows used as light, and gradients as decoration (a gradient that shows data, such as a palette swatch, is allowed);
- a centred hero block, or three equal cards in a row, or a big number in a card;
- fade-up on everything, hover lift, bounce, shimmer, spinning rings and smooth gradient progress bars;
- emoji or symbol characters as decoration, and a stock icon pack used as it comes;
- wide-tracked capital labels.

## Parts made once and reused

Previews and the real pages share one set, so the owner never approves a look the product cannot have: the switch, the slider (a cut thumb, keyboard and pointer), the choice tile, the field, the hex colour field, the dialog, the menu and the hover hint. They live in `design/prototype/styles.css` and `widgets.js`. A part that does not exist yet is built there first, then used.

## Type

IBM Plex Sans for people and IBM Plex Mono for machines. Weights 400, 500 and 600 only, because those are the files shipped. Text sizes step 12, 13, 14, 16, 20, 24, 32 and 44. Larger sizes are for the logo and posters only.

## Motion

Nothing moves unless it answers an action or a task is in progress. The one expressive moment is Burn. Every animation stops when Reduce motion is on or the system asks for less motion. The full list with lengths is in `design/SPECS.md`.

## Colour

Only the tokens in `styles.css` and the eight palettes. Text pairs are at least 4.5 to 1 and control borders at least 3 to 1 in every palette, and the theme engine measures it for any colour the person sets.

## What is not ours yet

`P4INZ_RULES.md` rule 1 says nothing may be made by the operating system. These are still the system's today, listed so they are planned and not quietly accepted. Only the first has the owner's written approval.

| Part | State | Plan |
|---|---|---|
| Windows file Open, Save and Import windows | Approved exception, temporary (owner, 2026-12-05) | Build Painz's own file window with folders, back, forward, up, places, drives, search, sort, list and grid views, previews, new folder, multi-select, a file type filter and a name field for Save. Then remove the exception. |
| Scroll bars | Coloured by Painz in the window and the Painz pages, not yet seen in a build | The window and the pages use `scrollbar-color` and `scrollbar-width: thin` in the palette. Web pages keep Firefox's own non-native scroll bars, which Firefox draws itself (not the system). Drawing them in full stays open if this is not enough. |
| Window frame and caption buttons (minimise, maximise, close) | Drawn by Painz (owner decision 52, 2026-12-23), not yet seen in a build | Tabs sit in the title bar on every system (`browser.tabs.inTitlebar` locked to 1). The three buttons use Painz icons as masks in the theme colours, with hover, press, focus and inactive states. Windows 11 snap layouts still work, because Firefox keeps the button roles. The window edge used for resizing is still the system's, and it has no visible drawing. |
| Right-click and page menus | Drawn by Painz in the palette, not yet seen in a build | `ui/chrome/painz.css` turns off the native and Windows "mica" menu look, uses palette colours, square corners and an accent mark on the active item. |
| Hover hints on browser buttons | Drawn by Painz in the palette, not yet seen in a build | The native tooltip look is turned off. Hints use the surface, text and line colours, the Painz font and square corners. |
| Notifications from the system | Not used by Painz | None needed. |
