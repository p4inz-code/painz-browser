# Painz 1.0: light audit and plan

Status: a first light audit, written on 30 December 2026 after the owner's two test rounds of 0.1.0-beta.1. Nothing here is built or decided. Every section still goes through the six planning rounds of rule 26 (technical, logical, design, market, features, audit) before work starts. Market facts below are marked "to source" until each one has a link.

## Where the beta stands

The owner's verdict: it works, it opens fast and searching works, 7 out of 10 today and 9 out of 10 with the fixes in `docs/BETA1_FINDINGS.md`. The weak part is how it looks: the setup window, the first-run page, the black new tab, the flat settings page and the effects that cannot be seen. The engine, privacy and Tor parts are in place, but the look is not finished.

So the order is: fix the 21 findings, then polish, then the big customisation work, then speed modes. Each step is checked by the Windows debug test (`docs/WINDOWS_DEBUG_TEST_PLAN.md`).

## The honest question: why Painz and not a Firefox someone set up themselves

Anyone can take Firefox, add uBlock Origin, a hardening file (Arkenfox user.js) and a userChrome.css theme. If Painz is only that, there is no reason to choose it. Painz has to do things that a self-made setup cannot, or that it does badly.

What a self-made setup costs a person, and what Painz can do instead:

| Self-made Firefox | Painz |
|---|---|
| Customising the look means writing CSS in `userChrome.css`, and Firefox updates break it | Every colour, shape, effect and page is changed in Settings, and Painz checks it against each update before it ships |
| Hardening means editing hundreds of prefs and knowing which ones break sites | Three named levels with a badge in the toolbar, and a per-site way down |
| Tor means a second browser (Tor Browser) | A Tor window inside the same browser, with its own look so it cannot be confused |
| No proof of what the browser contacts | Each release publishes a 600 second idle capture of every host contacted |
| Erasing traces means finding several menus | Burn, one key, with a clear list |
| Nothing checks contrast when you pick colours | Every palette and effect is checked for readable text |

That table is the pitch, and it only holds if each row is true in the build. Rows that are not true yet stay out of anything public (`design/WORDING.md`).

Other browsers already in this space, to compare in the market round (to source): LibreWolf and Mullvad Browser (hardening), Floorp and Zen (customisation on Firefox), Vivaldi (customisation on Chromium), Brave (privacy on Chromium), Tor Browser. The market round has to find out what their users complain about, with links, and Painz has to answer those complaints rather than copy features.

## Speed: what is possible and what is not

The owner wants Painz to be one of the fastest browsers. The honest limits:

- Painz uses Firefox's engine (Gecko). Changing the engine is not possible for a fork. Raw page speed is Firefox's speed, plus or minus what settings change.
- Painz is on Firefox ESR, which gets new speed work about once a year. The normal Firefox release gets it every four weeks. Moving Painz to the normal release would bring that speed sooner, at the cost of rebasing every patch every four weeks. This is a real decision for the technical round.
- Painz can never claim to be faster than Chrome unless it is measured. The plan: run Speedometer 3 and JetStream on the same CI machine for Painz, the same Firefox version and Chrome, and publish only the numbers measured, with the run linked.

What Painz can do:

- A performance mode for strong computers: more content processes, a bigger memory cache, no tab unloading, preloading of the next page on hover. Each setting is listed in Settings with what it costs in memory.
- A saver mode for weak computers or batteries: tabs unloaded after a set time, fewer processes, animations reduced.
- Faster start and close: the small stutter on open and close (finding 21) is measured by the Windows debug test and fixed.
- No telemetry, studies or background services, which Painz already has.

## Customisation: the big piece

The owner wants the most customisation of any browser. Proposed scope, to be designed in the design round before the major release:

1. The new tab page as a designed space. Search box position, size and shape. Search engine shown or hidden. Shortcuts on or off. The disc in several official versions, or the person's own image. A background: a colour, a gradient, an image, a GIF or a video, with a dim setting so the text stays readable.
2. A real default look for Painz. Today the default is black, which reads as unfinished. Painz needs one designed default that is clearly Painz.
3. Every element of the window: toolbar, tabs, sidebar, address bar, menus and panels, each with colour, shape and effect. Effects that are visible: a gradient that can be seen, shine and metal drawn as real light bands, plus new ones (glass, grain).
4. Presets: well-known palettes that people already use in other apps (Catppuccin, Nord, Gruvbox, Dracula, Solarized, Tokyo Night, Rose Pine and similar) and Painz's own. Each preset checked for contrast. Licences of each palette to be checked before shipping.
5. Built-in extras in the style of Kanvaz: four first-party add-ons that ship with Painz and can be switched off (decision 61).
6. Themes as files: a person can share a theme as one small file, and import someone else's. No marketplace and no server, as with Kanvaz.

Things that must stay true while doing this: every combination stays readable (the contrast check runs on every change), customisation never sends anything over the network, and the theme switch stays under 300 ms.

## Polish rules for the next build

These come straight from the two test rounds:

- Panels and dividers: settings and Painz pages use grouped panels with clear dividers, not one flat sheet.
- Text selection only where it helps: error details, About, codes, addresses, logs.
- Every Painz page and dialog follows the palette (Burn did not).
- The private window keeps the normal disc with a private marker. Cyan is only for Tor.
- The logo has a small-size version that reads at 16 px.
- Setup and first run: designed at their real window size, movable, with the logo.

## Order of work

1. Fix the 21 findings, build the Windows debug test, and run it until it is green. Then a beta.2 draft.
2. Planning rounds for customisation (this file's middle section), with design previews in the prototype.
3. Build customisation and the new tab page.
4. Planning rounds for performance and saver modes, with the speed measurement on CI.
5. 1.0.

## Answered on 30 December 2026

These are decisions 60 to 63 in `docs/QNA_PLAN_2026-12-04.md`.

1. Painz stays on Firefox ESR. Speed is measured, never assumed.
2. The four built-in add-ons: Theme maker and Tab manager (big and detailed), plus Page colours (any website in a dark or palette look, with a per-site off switch) and Quiet web (cookie banners rejected for you, tracking removed from links).
3. The default look is a designed dark one.
4. The first audience is customisers. Privacy stays the safe default under everything.

## The releases on the way to 1.0

Proposed on 30 December 2026 and shown in the design preview. The owner approves each design there before it is built, and presses Publish on every release.

| Release | What it holds | Gate before the draft |
|---|---|---|
| 0.1.0-beta.2 | The 21 findings | Windows debug test, install and uninstall test, browser tests, 600 second capture, accessibility audit |
| beta.3 | New default look, new tab page, presets, themes as files | The same, plus every preset passes the contrast check and a theme change stays under 300 ms |
| beta.4 | Theme maker, Tab manager, Page colours, Quiet web | The same, plus each add-on can be switched off and sends nothing |
| beta.5 | Saver, Balanced and Performance | The same, plus Speedometer 3 and JetStream results for Painz, Firefox and Chrome on one machine |
| Release candidate | No new features | Security and accessibility rounds, the five-person story, a person with a keyboard and a screen reader |
| 1.0 | The approved candidate | Website, screenshots and notes made from the final build |

Before presets ship, the licence of each borrowed palette is checked and listed in `THIRD_PARTY_NOTICES.md`.
