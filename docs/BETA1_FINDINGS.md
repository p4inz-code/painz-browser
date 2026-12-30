# 0.1.0-beta.1: what the owner found in the first test

The owner installed the draft on Windows on 30 December 2026 and tested it by hand. This is the list, with the cause found in the code for each item. Nothing here is fixed in the draft. Everything goes into the next build together.

The status of each item is one of: open, cause known, change made (not built yet), or waiting on an answer.

## Where each one stands (30 December 2026)

"Changed" means the code is changed and passed the checks that need no build. None of it has run in a real Painz build or on Windows yet. The per-item text below is the record of the first test and is left as it was written.

| State | Items |
|---|---|
| Changed, waits for a build | 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 19 |
| Size changed to 860 by 560, look waits for the owner | 3 |
| Drawn in the 1.0 preview, waits for the owner | 18, 20 |
| Open | 12 (Tor on Windows), 21 (open and close stutter, has to be measured) |

What was really behind some of them: the setup window could not move because Windows ignores the drag rule on a window without a custom title bar (2). The dropdown was unreadable because the theme set colour names that Firefox 153 no longer reads (7). The welcome page came back because it was marked finished only after the import (5). The empty toolbar slots were the Tor buttons, which had no icon (8).

## Installer

1. The setup file shows Inno Setup's stock icon in Explorer. Cause: `installer/painz.iss` named no icon. Change made (not built yet): `SetupIconFile` now points at the Painz icon, Explorer's file details name Painz Browser, and `package-windows.yml` fails if the setup's icon is not the Painz icon.
2. The setup window cannot be moved. It opens with no Windows title bar, and the drag rule on the drawn bar does not work on Windows. No test opened this window, because the install test runs setup silently. Cause known.
3. The setup window looks plain. It is a fixed 760 by 520 and the page was not laid out for that size, so it is mostly empty space with no logo. It needs a design at its real size. Open.

## First run

4. The first-run page does not fit the screen. It reuses the installer layout, and the Get started button falls below the window without the page scrolling to it. Cause known.
5. The look picked on the first-run page shows only after a restart, and the welcome page comes back. Likely cause: Chrome import is on by default and the page marks itself finished only after the import ends. If Painz is closed before that, the theme is saved but the finished mark is not. Picking a card also does not preview the look. Waiting on an answer (was Chrome import on).

## Themes and colours

6. Switching themes is slow and not live. Every change rebuilds the window's whole style sheet, a Firefox theme add-on is switched at the same time, and every open Painz page adds a listener that is never removed. Cause known.
7. On dark themes the address bar dropdown hides page titles and shows links in dark blue on black. The contrast check covered Painz's own colour pairs but not Firefox's dropdown, and no screenshot test opened the dropdown. Cause known.
8. The toolbar has empty slots where icons should be, and the reload button shows a grey square. Some Painz buttons draw no icon on Windows, or a hidden button keeps its space. Open.

## Logo

9. The new tab page and the welcome page use an old low-quality copy of the disc. The real files are in `assets/p4inz/`. Waiting on an answer: use `logo-disc.png` as it is, or give Painz its own browser icon.

## Settings

10. The settings page leaves a wide empty area on the right. Firefox caps the content width and Painz never changed it. Cause known.
11. The "Painz data collection and use" section shows Firefox's studies and telemetry text with the name swapped. It says past data will be deleted within 30 days, which is false: Painz collects nothing. The section should be hidden. Cause known.

## Tor

12. No Tor. `tor.exe` is in the Windows build (the build log says "bundled Tor 16.0.4 (windows_x86_64)"). Two likely causes: the Tor window is off unless "Enable Onion and Tor features" was switched on in setup, or a search went to DuckDuckGo's onion address from an ordinary window, which can never load. Tor has also never been started on Windows by a test. Waiting on an answer (was the Tor option on, and how the onion page was opened).
12b. Beta 2 on the owner's PC, 2026-12-30: Tor does start on Windows, but in a black console window. `tor.exe` is a console program and Painz never asked Windows to hide it. Pressing the button again while Tor was starting began another Tor with another window, because a start under way was not remembered, and nothing said that Tor was starting. Fixed in code: hidden start, one shared start, a note in the window, and tor ends when Painz is gone. Waits for a Windows build.

## Beta 2 on the owner's PC (30 December 2026)

Found while upgrading the owner's install and in the first minute of a recorded test. All are fixed in code and wait for a Windows build.

22. An update with Painz open never finished, also after Painz was closed. Cause: a failed folder move in Firefox leaves an empty target folder, and the next move goes into it.
23. The same failed update ended with exit code 0. It happens when the failure comes after some work; a failure in the first moment did give its code. Cause: setup let go of its "stay open" hold before it quit, so Firefox quit first with code 0.
24. "Remove everything" left the profile behind. Cause: the wrong folder, found by reading the code. No test had a profile in the real place.
25. Three runs of the setup left about 660 MB in the temp folder. Cause: the wrapper ends in a way that skips Inno Setup's own clean-up.
26. First run: the page was called "setup, doctor and uninstall" and showed a `chrome://` address, the disc was blown up and cut off, choices had an outline of 1.3 to 1 on Bone, the main button moved between steps, and two new tabs were left with Back leading into the welcome page.

27. Mozilla's fox on the "Unable to connect" page, in the site information panel, in recent browsing and in other panels. Cause: only three of the fox pictures were replaced. `scripts/brand-pictures.py` replaces the ones a person can meet and stops on a new one.
28. A private window had two flame buttons that do different things, and its tab was called `about:privatebrowsing`.
29. The hint text in the address bar was faint on Bone.

How 22, 23 and 26 to 29 were checked on 30 December 2026: a copy of the installed beta 2 with this branch's files in it, on the owner's PC, without a window and with a test profile. Beta 2 itself failed the same checks. Six quick presses of the Tor button started one Tor and no console window, and Tor connected in 10 seconds. Installing and uninstalling (22 to 25 in the real setup) still need the Windows build, because on the owner's PC they would touch the owner's own Painz.

Open, seen in the same check: the add-ons page opens on Mozilla's recommendations and says "Firefox recommends", Painz Settings shows its `chrome://` address, and new tabs are "New tab" on Painz's page and "New Tab" in Firefox's own places.

The recorded test with a real mouse and screen has not been done yet.

## Why the tests missed these

Every browser test runs on Linux. Nothing looked at the real Windows setup window, the address bar dropdown, the toolbar on Windows or how fast themes switch. The next round adds a Windows test run with screenshots of these screens.

## Second round (30 December 2026)

The owner's verdict: the browser works, it opens fast and searching works. 7 out of 10 now, 9 out of 10 with the fixes. These are the new items.

13. Settings has no structure. The side list and the sections sit flat on one background, with no panels and few dividers, so nothing groups. Open.
14. The gradient, shine and metal effects are hard or impossible to see. Cause known: each effect mixes the toolbar colour with 7 to 16% white, which on a 46 px bar is faint, and on a white toolbar (the light palettes) mixing in white changes nothing at all.
15. Text can be selected almost everywhere: menus, buttons, labels, the side list. Cause known: no Painz page sets `user-select`. Selection should stay only where it helps: error details, the About section, codes, addresses and logs.
16. The private window shows a cyan disc. Cause known: `ui/branding/painz/content/about-logo-private.png` is a teal copy of the logo. The private window should show the normal disc with a private marker.
17. The Burn dialog is always dark, even over a light palette. Cause known: `burn.html` sets `data-theme="dark"` and never reads the palette.
18. The new tab page is black with a small logo, so the first thing people see looks unfinished. Painz needs its own default look for this page. Open, part of the new tab design in `docs/PLAN_1_0.md`.
19. The sidebar footer icons (settings, synced tabs, history, bookmarks) sit loose at the bottom with nothing around them. Open.
20. Tab icons in the vertical tab strip: the Painz pages show the full detailed disc at 16 px, which reads as a purple blob. Open, tied to item 9 (logo).
21. Opening and closing the browser has a small stutter. Minor. Open.
