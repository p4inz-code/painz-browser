# Design lock

Nothing from Sprint 2 onwards is built until the designs are locked, pushed, reviewed by the owner's team and approved by the owner. This page is the rule, the checklist and the sign-off record.

## The order

1. Close the gaps listed below, in the prototype and the design documents.
2. Freeze. Tag the design as `design-v1`, with the prototype, the brand sheet, the setup, the site, the social cards and the wording audit in one commit.
3. The team reviews the frozen design. Feedback goes in as GitHub issues with the `design-review` label (a template exists).
4. Changes are made in a new commit and the tag moves to `design-v1.1`, `design-v1.2` and so on. Each change is listed in the changelog.
5. The owner says go or no-go for the build, in writing, in the sign-off table below.
6. After a go, Sprints 2 to 4 run without stopping until the public beta, as in `PLAN_TO_PUBLIC_BETA.md`. A change to a locked design after that needs the owner's yes, and is recorded here.

The Firefox build work from Sprint 1 (privacy layer, branding, CI) is not blocked by this. It does not touch the interface.

## What is designed already

The browser prototype (tabs, sidebar, workspaces, split view, shield panel, Burn, Tor window, settings with eight palettes, downloads, find, bookmarks, history, passwords, import, five error pages, permission prompts, command palette, status bar), the brand sheet and logo rules, the setup with Doctor, update and no-trace uninstall, the error system, the website, six social cards, the writing rules, the wording audit and the test script.

## Gaps to close before the freeze

These are the parts a real Firefox build will need that the prototype does not show yet. Each one needs a screen or a written rule. Tick them off here as they are done.

| Area | What was missing | Done |
|---|---|---|
| Settings map | A table of every real Firefox settings section, and where each one goes in the Painz settings (kept, moved, removed). | Written in `design/SETTINGS_MAP.md`. Screens are built from it in Sprint 2. |
| Context menus | Page, link, image, tab and text-field menus, with the keyboard map. | Written in `design/SPECS.md`. Screens are built from it in Sprint 2. |
| Native dialogs | Print, file picker, authentication, certificate and "open with" dialogs: which are restyled and which stay with the system. | Written in `design/SPECS.md`. Screens are built from it in Sprint 2. |
| Window frame | How the title bar behaves on Windows, macOS and Linux (buttons, drag area, full screen). | Written in `design/SPECS.md`. Screens are built from it in Sprint 2. |
| Reader, PDF and view-source | Whether and how they are themed. | Written in `design/SPECS.md`. Screens are built from it in Sprint 2. |
| Extensions | The add-on manager page and the toolbar menu for extensions. | Written in `design/SPECS.md`. Screens are built from it in Sprint 2. |
| High contrast | How the design looks under the system's forced colours mode. | Written in `design/SPECS.md`. Screens are built from it in Sprint 2. |
| Zoom and small windows | The chrome at 200% and 400% zoom and in a narrow window. | Written in `design/SPECS.md`. Screens are built from it in Sprint 2. |
| Right-to-left | A mirrored layout for the languages planned after English. | Written in `design/SPECS.md`. Screens are built from it in Sprint 2. |
| Motion | One page that lists every animation, its length and what it answers. | Written in `design/SPECS.md`. Screens are built from it in Sprint 2. |
| Icons | A sheet of every icon in the set with its name and size. | Written in `design/SPECS.md`. Screens are built from it in Sprint 2. |
| Privacy pages | The about page, the Safe Browsing off notice (decision 42) and the crash report preview. | Written in `design/SPECS.md`. Screens are built from it in Sprint 2. |
| Sync and accounts | A statement that there is none in 1.0 (open item O4). | Written in `design/SPECS.md`. Screens are built from it in Sprint 2. |

## Review package for the team

- The interactive prototype: https://p4inz-code.github.io/painz-browser/app.html
- The website design: https://p4inz-code.github.io/painz-browser/
- The brand sheet, setup and social cards in `design/prototype/` and `design/social/`.
- `design/TESTING.md` for the keyboard, screen reader and zoom runs.
- `design/WORDING.md` for every claim and what has to be true before it is made.
- `docs/DESIGN_AUDIT.md` for the checks that run on every push.

Reviewers should look for three things: does a screen make sense with the logo covered, can every action be done from the keyboard, and does any sentence say something the product cannot yet prove.

## Sign-off

| Version | Date | Reviewed by | Result | Owner decision |
|---|---|---|---|---|
| design-v1 | 2026-12-04 | Owner | Go for the build. Gaps above stay open and are closed as each part is built. | Go, no release on the way to the public beta |
