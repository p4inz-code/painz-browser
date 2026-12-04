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
| Update | Shows the new version and what changed, installs in place, offers to restart |
| Repair | Re-checks every file, replaces any that are damaged, keeps the profile |
| Uninstall | Choose what to keep or erase (profile, bookmarks and passwords, downloads), then remove |
| Errors | Disk full, a file in use, a damaged download, a newer version already installed, an unsupported Windows version |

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
