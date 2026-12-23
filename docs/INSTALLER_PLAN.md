# Installer plan

Status: planned, build in Sprint 4 (milestones 4.3 and 4.5). This document decides the shape and the constraints. No installer code exists yet. The screens are designed and clickable in `design/prototype/setup.html`.

## Goal

A Windows setup that looks like Painz and feels calm, without a native wizard. One clear question per screen, short choices, two actions: one quiet and one accented. It must install without administrator rights, check every file before it copies it, and leave nothing behind when it is removed.

## References

1. The owner's own installers. kinoz ships a thin single-file Inno Setup wrapper that never shows an Inno wizard. It unpacks the app to a temp folder and starts the app's own setup window (`kinoz.exe --installer`). It has silent options and fixed exit codes, and a script tests the full life cycle. Painz borrows the approach, not the code.
2. Kanvaz's `docs/INSTALLER_PLAN.md`. The useful lesson is to decide what each surface is for before styling it.
3. Firefox's own Windows installer (NSIS), whose branding file `ui/branding/painz/branding.nsi` already exists. It is the fallback if the custom route fails.

## Decision

Use the kinoz pattern. A thin Inno Setup wrapper (`painz-Setup-<version>.exe`, one file) unpacks the browser payload to a temp folder and starts it with `--installer`. The browser then shows our own setup page, the same design as `setup.html`, and does the installing itself. Firefox's chrome code can already write the registry (`nsIWindowsRegKey`), create shortcuts and read disk space, so no extra framework is needed.

Why this over the alternatives:

| Option | Look | Effort | Risk |
|---|---|---|---|
| Thin wrapper plus the browser's own setup page (chosen) | Exactly our design, no native controls | Medium | A full browser starts from a temp folder just to install, so the first screen takes a second or two |
| Firefox's NSIS installer, restyled | Native Windows controls, only the artwork changes | Low | Cannot match the design rules (no native controls) |
| A separate small app (Tauri or similar) | Our design | High | A second codebase and a second set of updates to maintain |
| Microsoft Store (MSIX) only | Store's own UI | Low | Not an option for people without the Store. It stays as a second channel, not the only one |

The Microsoft Store package is built in parallel from the same payload, using the `msix` assets that the branding template already contains. The Store signs it. The setup wrapper is the channel for everyone else, and it is unsigned until donations pay for a certificate, so SmartScreen will warn. The release notes say so.

## One setup for everything

The same program installs, manages, repairs, updates and uninstalls Painz. It decides what to show from what it finds. With no install it shows the installer. With an install it shows Manage, which offers Doctor, Update and Uninstall. It runs only when the user opens it, and nothing stays resident.

## Doctor

Doctor compares what is installed with what should be there, and fixes what it safely can. It never touches the user's bookmarks, passwords or settings, and it only reads the profile.

| Check | What it looks at | Fix |
|---|---|---|
| Program files | Every file against its published SHA-256 | Replace from the verified payload |
| Install record | The record matches what is on disk | Rewrite the record |
| Shortcuts | Start menu and desktop point to this install | Repoint them |
| Default browser entry | Registration intact, if Painz is the default | Rewrite the entry |
| Updater | The folder is writable, so updates can install | Report, with the folder |
| Profile | Opens and reads cleanly | Report only, never change |
| Free space | Room for the next update | Report |
| Leftovers | Temp files from earlier setups | Remove them |

The report lists only what Doctor checked. "Everything looks healthy" appears only when every check passed.

## Uninstall: no trace

Uninstall removes the program, its shortcuts, its registry entries (current user only), its cache and its temp files, every time. It asks only about the user's data, with three choices.

- Keep my data: bookmarks, history, passwords, settings and extensions stay in the profile folder so a later install picks up where the user left off.
- Let me choose: keep or remove bookmarks and history, passwords, settings and themes, and extensions and their data, one at a time.
- Remove everything: erase the data too. The screen says it cannot be undone and suggests exporting first.

Downloads are never touched.

How "no trace" is made true:

1. At install time setup writes an install record that lists every file, shortcut, registry key and scheduled item it created, with the user's options.
2. Uninstall removes exactly what the record lists and nothing else. A review screen shows the list, grouped, before anything is removed.
3. After removing, setup looks in each place again (the folder, the shortcuts, the registry keys, the cache and temp locations) and builds a receipt from what it found. The receipt says "none left" only for places it checked.
4. A file that is still in use is scheduled for removal at the next restart, and the receipt says so plainly, without alarm (code PZ-LATER-07).
5. The life-cycle test installs, uses Painz, uninstalls with "Remove everything", then scans the profile, the install folder, the shortcut folders, the current user's registry and the temp folders for anything named Painz. The release is blocked if it finds any.

The registry key names are finalised in Sprint 4. The design shows them in general terms until then.

## Artwork

The panel on the left is a short looping animation (a GIF, with a still image for people who ask for less motion). It is generated from the official logo by `scripts/make-setup-art.py`, so nothing in it is invented.

## What the setup does

1. Unpack the payload from the wrapper to a temp folder.
2. Check each file against the SHA-256 list that ships inside the payload. If anything differs, stop before copying a single file.
3. Show our setup page: welcome, licence, location, options, installing, done.
4. Copy the files to a side folder next to the destination, check them again, then swap the folder in. A failed swap rolls back to the old version.
5. Write an install record, the shortcuts and the uninstall entry for the current user only.
6. Remove the temp folder when the process ends.

Everything is per user. The default location is `%LOCALAPPDATA%\Programs\Painz`, or the first internal non-system drive if there is one, as kinoz does. No step needs administrator rights. This matters for Firefox's updater, which has to be able to write into its own install folder.

## Look

Taken from kinoz's own setup window and pushed further. A custom title bar with drawn minimise and close buttons. A tall artwork panel on the left with the logo, the name and one line, then a step rail whose connecting line is the crack motif and turns green as steps finish. A content panel on the right with a small step label, one heading and one short paragraph. Progress is drawn as a crack that fills, not a bar. The folder picker is drawn by Painz inside the setup window (breadcrumb, folder list, New folder), so no Windows file dialog ever appears. Messages are specific and calm, for example "Not enough free space on that drive (410 MB needed)". The welcome screen runs three honest checks (Windows version, free space, setup files against their SHA-256) before it lets you continue.

## Screens

All of them are designed in `design/prototype/setup.html`.

| Flow | Screens |
|---|---|
| Install | Welcome (with three checks), licence, location (with the folder picker and live validation), options, installing (crack progress and the checksum log), done |
| First run | Welcome, import, privacy level, look, search engine, summary |
| Manage | The start screen when Painz is already installed: Doctor, Update, Uninstall |
| Doctor | Eight checks, fixes what it safely can, reports only what it found |
| Update | Shows the new version, installs in place, offers to restart |
| Uninstall | Choose what happens to your data, review exactly what will be removed, remove, then read a receipt |
| Errors | Eight calm messages, see [ERROR_SYSTEM.md](ERROR_SYSTEM.md) |

Options on the install screen, all off by default except the first: a desktop shortcut, start with Windows, set as the default browser, and Onion and Tor features. Nothing is installed that was not asked for, and no third-party offers ever appear.

## Silent install and exit codes

For scripts and the in-app updater. All options are optional.

```
painz-Setup-<version>.exe /SILENT /DIR="D:\Programs\Painz" /NOLAUNCH=1 /DESKTOP=1 /DEFAULT=1 /TOR=1 /ALLOWDOWNGRADE=1
```

| Exit code | Meaning |
|---|---|
| 0 | Done |
| 1 | Failed |
| 2 | Another setup is already running |
| 3 | A newer version is already installed |
| 4 | Not enough disk space |
| 5 | The payload could not be unpacked or failed its checksum |

## Safety rules

- Never copy a file whose checksum does not match.
- Never write outside the install folder, the current user's registry keys, the Start menu and desktop shortcuts, and the temp folder.
- Refuse Windows, Program Files, whole drives and network shares as a destination.
- Run one setup at a time.
- Do not overwrite a newer install unless the user asks for the older version on purpose.
- Uninstall removes only what the install record lists, and asks before touching the profile.
- No network call during setup. A silent install makes none at all.

## How it is tested

A script runs the whole life cycle on a clean machine or runner: install, update, repair after damaging a file, downgrade guard, a locked file, destination rules, every silent option and exit code, then uninstall. It runs in CI on a Windows runner before any release. A release is blocked if it fails, the same hard gate kinoz uses.

## Milestones

| Milestone | Work |
|---|---|
| 4.3 | Payload build in CI, the thin wrapper, the `--installer` mode, the Store package |
| 4.5 | The setup page and first-run wizard from the prototype, in the real browser |
| 4.7 | The life-cycle test as a release gate |

## Open questions

- Does Firefox's updater accept an install that our setup wrote, or does the update need to go through the setup too? Test in Sprint 4 before choosing.
- Whether to ship an ARM64 build of the wrapper at launch.
- Whether the Microsoft Store listing needs a different wording for the Tor option.

## Compared with the Kanvaz installer (2026-12-23)

The owner wants every P4inz installer to work the same way. Kanvaz's setup (its `demo/installer/DESIGN_SPEC.txt`) has these parts. Where Painz stands on each:

| Kanvaz part | Painz |
|---|---|
| Install with folder and shortcuts | Done. Per user only, by design. |
| Progress and a done screen | Done. |
| Launcher with version and "check updates" | The Manage screen shows the version. The update check waits for the in-app updater (decision 54). |
| Recognises an installed copy and updates it | Done for the beta: found from the uninstall entry, wherever it is. |
| Doctor with copy info and a way to report a problem | Doctor and Copy details are done. A "report a problem" link to the issue tracker is planned. |
| Uninstall with a switch for user data | Done, with keep, choose or remove all. |
| First run with look and update choices | Done for the look. The update choice comes with the updater. |
| Quiet updates, off by default | Comes with the updater, off by default. |
| File types ("Open with") | Setup offers to make Painz the default browser. Windows only lets the person choose, so Painz opens Windows' Default apps page on its first start. |
