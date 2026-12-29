# The five-person story test

P4INZ_RULES rule 27: before a beta, the product is used the way people use it, not only one button at a time. The test is `tests/browser/story.py`, run by `.github/workflows/story.yml` on a finished Linux build. It runs again for every version.

The five people are made up for this test. They are not users, reviews or numbers, and nothing here may be shown as if they were.

## The project

Plan a family trip to Goa on a shared laptop, then hand the laptop back clean.

## The five

| Person | Who they are | What they do in the story |
|---|---|---|
| Asha | Student, new to Painz, careful, reads every screen | Sets Painz up on the first-run page, then searches for train fares from the start page |
| Karan | Designer who wants the browser to look his way first | Picks a palette and an accent in Settings, tries horizontal tabs and goes back, sets the protection level |
| Ravi | Journalist in a hurry | Opens a Tor window, checks it goes through Tor, looks at the circuit, opens an onion address |
| Meera | Uses only the keyboard (and a screen reader at home) | Opens the command palette with Ctrl+K to reach Settings, burns her session with Alt+B, Tab and Enter |
| Leena | Parent who shares the laptop | Adds a Kids workspace, sets Strict for one site, checks for updates, clicks Burn before handing the laptop back |

## How it is run

Real screens in a real build, on a virtual display at 1440 by 900. Toolbar buttons are clicked with real X11 mouse events (xdotool), shortcuts and typing are real key presses, and page controls are clicked through the page. Controls inside toolbar panels are the one exception: the pointer moves there for real, but the press is the control's own click in the panel's page, which runs the same code a mouse click runs. On a display with no window manager, neither X clicks nor Firefox's native mouse events reach popup panels. Typing into a panel is real key presses. Each step records whether it worked, how long it took and what the person saw, with a screenshot. A list of every feature is ticked off, and a feature nobody completed is named in the report.

The Windows setup screens can not be driven on the build machines. The setup's install, Doctor and uninstall are proven by `installer-test.yml` on every Windows build, and the setup screens are part of the owner's own test of the beta draft.

## What the story found, and what was fixed

The first runs of the story found five real bugs that every earlier test had passed.

1. First run had no choices after the welcome step. Each step's panel collapsed to zero height, so import, privacy level, look and search engine could not be picked. Asha could not finish setting up. Fixed in the design's layout; the story now clicks through every step.
2. A Tor window could hold an ordinary tab. It opened with Firefox's usual first tab next to the Tor tab, and the + button made ordinary tabs too, which went out directly in a window that looked like Tor. Ravi would not have known. Fixed: a Tor window holds only Tor tabs, and a request from an ordinary tab in it is refused.
3. Most toolbar buttons did nothing. Firefox 153 renamed `ownerGlobal` to `documentGlobal`, and every button that used it failed without a message: settings, workspaces, protection, circuit, new identity and onion. Karan, Leena and Ravi were stuck. The story's event counter showed the click and the command arriving while nothing happened. Fixed, and the validator now refuses the old name.
4. The look picked on the first-run page did not change the window. First run switched Firefox's theme but not Painz's palette. Asha would have picked Bone and kept Fracture. Fixed.
5. The workspaces panel listed four workspaces named "undefined". They are Firefox's built-in containers, whose names come from a translation, not a name field. Leena would not have known which was which. Fixed in code with a unit test, and Painz's own no-container workspace is now called Default, because it had the same name as Firefox's built-in Personal container. The browser check of this fix is part of the next story run.

What worked well from the start: Ctrl+K opens the palette with the cursor already in its field, so Meera could type at once; the first match for "settings" was Painz settings; the Tor window went through Tor and loaded an onion address in a few seconds; the start page search went straight to DuckDuckGo.

## The latest run

The latest run's report is the `story-report` artifact of the newest `story` workflow run, with a screenshot of every step. Its result is copied into the beta's release notes.
