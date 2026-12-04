# Contributing

Contributions are welcome. Painz Browser is free software and stays that way.

## Before you start
- Small fixes: just open a pull request.
- Bigger changes: open an issue first so we agree on the direction.
- By contributing you agree that your work is released under the project's license (GPLv3). Your authorship is kept in the git history.
- Read the tie-breaker rule in [PLAN.md](docs/PLAN.md): security, then privacy, then compatibility, then looks.

## How changes are organised
This repository does **not** contain Firefox's source. It holds changes on top of it:

| Folder | What goes there |
|---|---|
| `patches/` | Patches to Firefox source, applied in the order of `patches/series`. Keep them **small and single-purpose**. |
| `config/` | `policies.json` and the autoconfig prefs. Prefer this over a patch whenever a pref or policy can do the job. |
| `branding/painz/` | Names, icons, about page. Never add Mozilla's marks. |
| `mozconfig/` | Build configuration per platform. |
| `scripts/` | Fetching, verifying and patching. |
| `upstream/` | The pinned Firefox version and its SHA-256. |

The order of preference is: **a pref or policy, then a small patch, then new code.** Every patch is a cost on every future Firefox update.

## Patch rules
- One patch, one purpose, with a header that says **what** and **why**.
- A patch must apply cleanly to the version in `upstream/VERSION`. CI fails on any reject.
- Name patches `NNNN-short-description.patch` and list them in `patches/series`.

## Build and test
Builds run on GitHub Actions. To check that the patches apply on your machine:
```
scripts/fetch-source.sh
scripts/apply-patches.sh
```
That downloads about 800 MB, and needs a POSIX shell (Git Bash works on Windows), `curl`, `tar` with xz support, and `patch`.

## Accessibility
Anything you add to the browser's own UI must work with a keyboard alone and with a screen reader, and meet WCAG 2.2 AA contrast. Say how you tested it in the pull request.

## Privacy
A change that makes any network request not started by the user needs a clear reason, and a line in [PRIVACY.md](PRIVACY.md).
