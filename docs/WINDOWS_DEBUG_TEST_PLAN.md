# Windows debug test: plan

Status: planned on 30 December 2026, to be built next. Nothing here runs yet.

## Why

Every browser test so far runs on Linux. The owner's first test of 0.1.0-beta.1 on Windows found 12 problems (`docs/BETA1_FINDINGS.md`) that no test saw. This test uses the real Windows build the way a person does and writes down, for every step, what was done, where, when, what was expected, what happened, and how it failed.

## Where it runs

On a GitHub Actions `windows-2022` runner, never on the owner's PC. It is started by hand with the run id of a `build-windows` run and a `package-windows` run, like `installer-test.yml`. One run takes about 30 minutes.

## What it drives

1. The real setup file, opened with its window (not silently). Real mouse and keyboard input goes through Windows' own input calls (SendInput), so clicks and drags behave as they do for a person.
2. The first-run page, from the first screen to Start browsing, at 1366 by 768 and at 1920 by 1080 with 125% scaling.
3. The browser: tabs, pinned tabs and Ctrl+W, the backtick sidebar key, the address bar and its dropdown, the toolbar buttons, each protection level, Burn, workspaces, settings (every theme and effect, extensions, updates), and a Tor window.
4. Close, reopen, then uninstall.

Marionette, Firefox's remote control, is used only to read state (prefs, the DOM, console messages). Actions go through real input, so a button that only works from code is reported as a failure.

## What it records for every step

Each step writes one line to `steps.jsonl`:

- the step name and the person from `docs/STORY_TEST.md` doing it
- the time it started and how long it took, in milliseconds
- the window or page, and the control by its id and position on screen
- the action (click, key, drag, type)
- what was expected and what was found
- a pass or fail, and for a failure the reason in one sentence
- a screenshot before and after, and the console errors that appeared during the step

At the end the run also keeps the browser console log, `tor.log`, the install record, the prefs that changed, and a short `report.md` listing every failure first.

## Checks aimed at the 12 findings

| Finding | What the test measures |
|---|---|
| Setup icon | The icon Windows reads from the setup file matches the Painz icon |
| Setup window cannot move | A drag on the title bar moves the window by the same distance |
| Setup looks plain | A screenshot of each setup screen, for the owner to judge |
| First run does not fit | Every button on every screen is inside the window, or reachable by scrolling |
| Look not applied | The window colours change within 1 second of Start browsing, with no restart, and the first-run page does not come back after a restart |
| Theme switching slow | The time from a click on a theme to the new colours on screen, for every theme. Fails above 300 ms |
| Dropdown text invisible | Contrast of titles and links in the address bar dropdown, on every theme. Fails below 4.5:1 |
| Empty toolbar slots | Every toolbar button has visible pixels in its icon area |
| Old logo | The logo on the new tab and welcome pages is the chosen file, compared pixel by pixel |
| Settings blank space | The settings content fills the window width at 1920 px |
| Studies section | The data collection section is not shown |
| No Tor | Tor starts on Windows, check.torproject.org says Tor, and an onion search from an ordinary window shows a clear message instead of "Server not found" |

## How a failure is reported

The run turns red when any step fails, after the report and screenshots are uploaded. The job prints the failure list so it can be read without downloading anything. Each failure links to its screenshots by step number.

## Answers from the owner (30 December 2026)

1. The limits are left to Claude. Theme switch: the new colours on screen within 300 ms. Opening a window: within 1 second. Closing: no frame longer than 100 ms while the window closes.
2. Screen sizes: the ones most people use, not rare ones. The run covers 1366 by 768, 1536 by 864 (1920 by 1080 at 125% scaling), 1920 by 1080 at 100% and 150%, and 2560 by 1440. The app must be comfortable at all of them.
3. Yes to a screen recording of the whole run. The run should be as detailed as possible: every step timed, a screenshot before and after, console errors per step, and a report that puts failures first.
