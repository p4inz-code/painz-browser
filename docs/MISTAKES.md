# Mistakes and the checks that stop them

Written for Painz Browser on Firefox ESR 153.9.0, 2026-12-22. Read this before starting work (`P4INZ_RULES.md`, rule 16). Each entry says what happened, why, and the check that now catches it.

## A Firefox module moved and the toolbar buttons vanished

What happened: on the first real browser test run (Linux build 47971957778) the Burn, protection, settings and workspaces buttons and the first-run page did not appear.

Why: `CustomizableUI` lives at `moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs` in this Firefox. Our code imported the old `resource:///modules/` address, which no longer exists. Reading code did not show it. Only a built browser did.

Check: `scripts/check-imports.py` looks up every module address our code imports in the real Firefox source, in CI, before any build.

## A Firefox object was removed and search broke

What happened: the start page search, the first-run search choice and the onion engines used `Services.search`, which this Firefox no longer has.

Why: the code was written from memory of older Firefox versions.

Check: `scripts/check-services.py` compares every `Services.*` name we use with the list in the Firefox source, in CI.

## A list out of order would have stopped the Firefox build

What happened: the `EXTRA_JS_MODULES` list in `ui/painz/moz.build` was not in alphabetical order. The Firefox build system refuses that, hours into a build.

Check: `scripts/validate.py` fails when a `moz.build` list is out of order.

## Stray control characters in files

What happened: Python written through a shell heredoc turned `\n` and `\1` into real control characters, which broke several files.

Why: the shell tool rewrites backslash sequences inside heredocs.

Check: `scripts/validate.py` rejects control characters in text files. Files are written with the editor tools, not through heredocs.

## An install test that passed while installing nothing

What happened: the Windows install and uninstall test looked green, but no install had happened.

Why: the program is `painz.exe`, not `firefox.exe`, and the Windows launcher returns at once, so the test read an empty result as a pass.

Check: the test fails when there is no install record, the wrapper and test use `-wait-for-browser`, and the setup command writes a report file the test reads.

## A report file that was never written

What happened: the setup command's report was opened in append mode, which fails when the file does not exist yet.

Check: the report uses `appendOrCreate`, and the browser test harness always writes its own report, so a crash shows up as a failure instead of silence.

## Prefs that Firefox ignores

What happened: some privacy prefs no longer exist in this Firefox, and the Remote Settings pref is ignored on release builds.

Check: `scripts/check-prefs.py` checks every pref and policy name against the Firefox source. Remote Settings is turned off by policy.

## Three browser test failures that were the tests' own fault

What happened: on the first ESR 153.9 build (browser-tests run 51342012643, 23 passed, 3 failed) three checks failed for reasons in the tests, not the browser.

Why: the first-run tab is the selected tab, and the test navigated it to its own page before checking for it. The ad-blocking probe ran a second after start, before uBlock Origin had loaded its filter lists. The Tor window call had the default 30 second script limit, and tor can take two minutes to start.

Check: the first-run check now runs before any navigation, the ad probe repeats for up to a minute, and the Tor calls have a 240 second limit. A test that waits on something slow says so in a comment next to it.

## A pinned Tor file that moved off its server

What happened: the Linux build of 2026-12-22 (run 51127227200) compiled Firefox ESR 153.9.0 for about 90 minutes and then failed in its last step with a 404 when it fetched the Tor expert bundle 16.0.3.

Why: `upstream/TOR` pointed at `dist.torproject.org`, which keeps only the newest Tor Browser versions. When 16.0.4 came out, 16.0.3 was removed there.

Check: the pin now uses `archive.torproject.org`, which keeps every version. The weekly check has a new job that asks every pinned address in `upstream/` (and the Firefox source) for its headers and fails if one is gone. It was tested both ways: all five current addresses answer, and the old 16.0.3 address returns 404.

## A pinned Firefox that fell behind

What happened: the weekly check of 2026-12-21 failed because Mozilla shipped ESR 153.9.0 while we were pinned to 153.8.0.

Why: nothing is wrong with the check. This entry is here so the next update follows the same steps: change `upstream/VERSION` and `upstream/SHA256` from Mozilla's `SHA256SUMS`, change the "Applies to" line in each patch, and let the CI build prove the patches apply before calling it done.

Check: `weekly-check.yml` already fails when the pin is behind.

## The ad check could never pass, and two other checks judged the wrong thing (2026-12-23)

What happened: the browser test for uBlock Origin made its ad request with `fetch()` from the driver's script sandbox. That request carries a privileged principal, and extensions never see those, so the check failed on every run since it was written. The caption-button check expected maximise to show on a maximised window, and expected the button box on a display that gives the window no custom title bar. The Tor check hit the driver's own 120 second HTTP limit, not the script limit that had been raised.

Check now: the ad request is a script element the page adds itself. The caption check reads `sizemode` and `customtitlebar` from the window and judges against them, and skips with the reason when there is no custom title bar. The Tor window is started and its result is read every five seconds. The Burn check names the cookie hosts before and after, so a surviving cookie explains itself.

## The Tor window could not start, and the tests hid it (2026-12-23)

What happened: `PainzTor.startTor` waited with a bare `setTimeout`. A system module has no such global, so every Tor window stopped with a ReferenceError. The browser test never saw it, because the driver's own 120 second limit ended the test first. The ad probe also needed more fixes. It asked for `adsbygoogle.js`, and that request got an answer even from the page's own script while uBlock Origin had 416,338 network filters loaded. The likely reason is that uBlock Origin serves a harmless stand-in for that file so anti-adblock checks do not notice. The probe now asks for two ad addresses that are simply blocked. And the Burn check counted cookies while the test page was still open, and the test server sets its cookie on every request.

Check now: every timer in `ui/painz/*.sys.mjs` is imported from `Timer.sys.mjs` (search for a bare `setTimeout(` before a push). The ad request is a `fetch` made by the page's own script. The Burn check leaves the page before Burn and lists every request the site got afterwards.

## Two more things the ad and Tor checks had hidden (2026-12-23)

What happened: with the timer fixed, tor still stopped at once on Linux. Run by hand, it said `libevent-2.1.so.7: cannot open shared object file`. The expert bundle keeps its libraries next to the program, and nothing told the loader to look there. The ad probe was also still wrong after the page made the request itself: uBlock Origin's logger showed the request matched `||googlesyndication.com^` and was answered with its `noop.js` stand-in, so the page saw a reply. uBlock Origin was blocking the whole time.

Check now: Painz sets `LD_LIBRARY_PATH` to tor's folder for the one launch and puts it back after. The ad check reads uBlock Origin's own logger and passes only when every ad address shows there with a blocking filter. When the Tor check fails, the report includes tor's log and the output of `tor --version` and `tor --verify-config`.

## The circuit panel only knew one kind of circuit (2026-12-23)

What happened: the panel looked for the site's circuit among tor's GENERAL circuits. Tor 0.4.8 and later carry most connections over Conflux, two linked circuits marked CONFLUX_LINKED, so the panel found nothing and said the site had no circuit yet. The test fixture only had GENERAL circuits, so the unit tests passed. Asking tor directly during the browser test showed the real list.

Check now: a unit test with a Conflux circuit list. When the browser check fails, the report includes the state, purpose and user name of every circuit tor has.

## Every Painz page was empty in the built browser, and the tests passed (2026-12-25)

What happened: Firefox's 153 line applies a baseline policy to every chrome: page (`security.chrome_baseline_csp.enabled`, on by default): `script-src chrome: resource: moz-src:`. It blocks inline scripts. Every Painz page kept its main script inline, so first run, Burn, settings, the panels and workspaces showed only their static HTML. The browser tests checked headings, which are static, so they passed. The first real screenshots showed it.

Check now: `scripts/make-setup-page.py` moves each inline script into its own file and stops the build if a page still has an inline script, an inline handler or a `javascript:` link. The browser tests open every Painz page, check that its script built the page, and fail on any security policy block in the console. Real screenshots of every page are taken from each build (`screenshots.yml`) and looked at.

## The pages lost their controls, and setup quit half way (2026-12-25)

What happened: once the page scripts ran, the pages still had no buttons. Firefox cleans HTML set through innerHTML on privileged pages and drops form controls ("Removing unsafe node. Element: button" in the console). Separately, a setup action opens no window, Firefox quits when it has none, and the install was cut off while copying files. The morning log showed it: the error came from inside AsyncShutdown. Also, CI had three ways to look green while failing (browser tests, the accessibility audit, the privacy gate), and the Windows package step used a Chocolatey package that had left its feed.

Check now: the built pages load `chrome-html.js` first, so innerHTML parses through setHTMLUnsafe. The browser tests count each page's controls and fail on any "unsafe node" or policy message. The setup handler holds `enterLastWindowClosingSurvivalArea` until it has written its result. Those three workflows now turn red on a failure after uploading their report, and the Windows package uses the runner's Inno Setup 6 with its version printed.

## First run had no choices, and a Tor window could hold an ordinary tab (2026-12-29)

What happened: the five-person story test (rule 27) found both, and no earlier test had. The first-run steps after the welcome used a panel set to `flex:1` with `min-height:0` inside a column with no fixed height, so the panel collapsed to zero and its choices could not be seen or clicked. The browser tests only checked that the page drew some controls. The screenshots of the Tor window showed an ordinary "New Tab" next to the Tor tab: the window opened with Firefox's usual first tab, and a tab made with + or Ctrl+T was ordinary too, so it went out directly in a window that looked like Tor.

Check now: the story test clicks through every first-run step and fails if a choice can not be clicked. The browser tests check that every tab in a Tor window is a Tor tab, straight after opening and after a new tab. The proxy filter refuses requests from an ordinary tab in a Tor window, so a missed case fails closed.

## Most toolbar buttons did nothing, and no test noticed (2026-12-29)

What happened: Firefox 153 renamed `Node.ownerGlobal` to `documentGlobal`. Every Painz button handler found its window with `event.target.ownerGlobal`, which is now undefined, so `win.gBrowser` threw and Firefox's widget code logged it to its own log, not the console. The settings, workspaces, protection, circuit and onion buttons did nothing. The Tor and Burn buttons kept working only because they accept no window. The browser tests checked that the buttons exist, not that they work. The five-person story test clicked them with a real mouse, and its event counter showed the click and the command arriving while nothing happened.

Check now: `scripts/validate.py` refuses `ownerGlobal` and `Services.search` in Painz code. The browser tests press the settings, workspaces, protection and Burn buttons and check that each opens what it should. The story test clicks every button with a real mouse and records the events a button received when a click does nothing.

## Colours that Firefox no longer reads (2026-12-30)

What happened: the address bar dropdown was unreadable on dark themes and several toolbar colours never applied. The theme engine set names such as `--toolbar-bgcolor`, `--toolbar-field-color` and `--arrowpanel-background`, which appear nowhere in the Firefox 153 source. Setting a name nobody reads gives no error. The contrast test passed because it measured Painz's own colours, not the ones Firefox drew.

Check now: a unit test covers the text, address and action colours of the dropdown on every palette. Nothing yet compares the names Painz sets with the Firefox source. That check belongs next to `check-services.py`, and the Windows debug test has to open the dropdown and look at it.

## A preview tool that no longer matched the pages (2026-12-30)

What happened: `preview-chrome-pages.py` had stopped working after page scripts moved to their own files, so design changes to Settings and first run could not be looked at without a build. That is part of why their faults reached the owner.

Check now: `make-next-preview.py` builds on it and shows the same pages, so a broken preview is seen the next time a design is shown.

## Setup said it worked when it had not, and uninstall forgot the profile (2026-12-30)

What happened: on the owner's PC an update with Painz open changed nothing and ended with exit code 0. "Remove everything" would have left the whole Painz profile on the computer. Every run of the setup also left its unpacked files in the temp folder.

Why: the install test ran one clean install and one uninstall, on a machine without a Painz profile and with Painz closed. A note in that test said the launcher may not pass the exit code on. That was the bug itself, written down as a fact of life and worked around.

Check now: `installer-test.yml` updates with Painz open, updates while Painz closes, uninstalls from the installed copy, and uninstalls with a Painz profile and a Firefox profile in place. It fails when the program's exit code differs from the result it reported. `package-windows.yml` runs the finished setup and fails if anything stays in the temp folder.

## Mozilla's fox on Painz's own error page (2026-12-30)

What happened: the page a person sees when a site cannot be reached showed Mozilla's fox next to "Painz can't connect". So did the site information panel and several empty lists. Painz replaced three fox pictures and nobody looked for the rest.

Why: the brand scan reads text, not pictures, and no test looked at an error page.

Check now: `scripts/brand-art.py` runs before every build and in the quick check on every push to a pull request. It stops when a listed picture is gone or when Firefox has a fox picture that is not listed. It goes by file name, so a fox in a file with another name still needs a person's eyes.

## A Tor tab that went out without Tor (2026-12-31)

What happened: after a restart, a tab in the Tor container connected directly until the first Tor window was opened. Pages from Tor windows were in the history, although `PRIVACY.md` says they leave nothing behind. Sites in a Tor window could reach programs on the same computer.

Why: the filter that sends the container through Tor was set up by the button and not by the start of the browser. The browser tests opened a Tor window and looked only at that window.

Check now: `tests/browser/tor.py` restarts Painz with the Tor container in place, looks in the history, the closed windows and the cookies, asks for a page on this computer, and reads a network capture for names that were used only in a Tor window.

## Onion addresses that did not open where people type them (2026-12-31)

What happened: the owner searched with the onion engine in an ordinary tab and got "Server Not Found". The first fix moved the address to a separate Tor window, needed the Tor switch in Settings and failed when tor was not ready yet. The owner was still stuck.

Why: Tor was built and tested as a window you open first. Nobody listed the ways a person reaches an onion address.

Check now: `tests/browser/tortabs.py` starts every case in an ordinary window: typed, searched, bookmarked, from a site, from a menu, in a private window, with Tor off, killed or unable to start, and looks at what stays on the computer.
