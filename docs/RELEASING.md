# Releasing Painz Browser

How to cut a release so a second person can do it without the original maintainer. No release exists yet. This is the process the first one will follow, and it is checked against the real workflow file (`.github/workflows/build.yml`).

## What a release is

A release is a git tag `vX.Y.Z` pushed to `p4inz-code/painz-browser`. GitHub Actions builds the browser, writes a SHA-256 for every file and creates a pre-release. Until 1.0 every release is marked as a pre-release. The owner reads it and publishes it by hand.

"Shipped" means the release is public, shows the checksums and the correct Firefox version. A pushed tag is not shipped.

## What you need

- Write access to the repository. Today the owner is the only collaborator.
- The `gh` command line tool, signed in.
- No secrets. The workflow uses only the built-in `GITHUB_TOKEN`.
- No signing certificates yet. Windows ships through the Microsoft Store (which signs it) from Sprint 4. macOS and Linux builds stay unsigned until donations pay for certificates, so SmartScreen and Gatekeeper warnings are expected and must be explained in the release notes.

## Before you tag

1. Work on `main` with a clean tree.
2. Run `python scripts/validate.py`. It must report no errors.
3. Confirm `upstream/VERSION` is the newest Firefox ESR point release, and that the build with that version passed (see the `check` and `linux` jobs).
4. Open `design/WORDING.md`. Every claim in the release notes and on the website must be one it allows. Anything marked "design target" stays out until its proof exists.
5. Move the `## [Unreleased]` entries in `CHANGELOG.md` under a new heading `## [X.Y.Z] - DATE - SUMMARY` and start a fresh `[Unreleased]` section.
6. Read the pre-release notes template below and fill it in.

## Steps

```bash
git tag vX.Y.Z
git push origin vX.Y.Z
```

The workflow then runs the `check` job, the `linux` build (and, once they exist, the Windows and macOS builds), and the `release` job. Watch it with:

```bash
gh run watch --exit-status
```

A full build takes hours. If a step fails, the job prints the errors and uploads `build-log-linux` as an artifact. Fix the cause, delete the tag, and tag again:

```bash
git push origin :refs/tags/vX.Y.Z
git tag -d vX.Y.Z
```

Tags are protected by a ruleset once the repository has releases, so deleting one needs the owner.

## After the build

1. Download the archive and its `.sha256`. Check the hash with `sha256sum -c` or `certutil -hashfile <file> SHA256`.
2. Start it on a clean profile. Check the about page says Painz and the Firefox version you expect, and that no Firefox or Nightly name or logo is visible.
3. Run the privacy capture from `design/TESTING.md`. Nothing may leave the machine except what `PRIVACY.md` lists.
4. Publish the pre-release from the GitHub releases page.
5. Update the version in the README badge and the website, if either names one.

## Making the beta draft

`beta-release.yml` (Actions, Run workflow) makes a draft pre-release from builds that already exist. It needs the run ids of the Linux build, the Windows build, the Windows setup, the AppImage, the install test, the browser tests, a 600 second smoke run and the accessibility audit. It refuses, and says why, unless the install test ran and passed, the browser tests report no failure, the idle capture passes the privacy gate and lasted 600 seconds, and the audit found no serious fault. The draft is not public. The owner reads it and publishes it by hand.

## The beta checklist (what has to exist before the owner publishes)

Nothing here publishes anything. Each item is a CI artifact the owner can look at.

1. A `build` run on the tag with the Linux archive and its `.sha256`, and a `build-windows` run with the Windows archive.
2. `package-windows.yml` output: the one-file setup and its `.sha256`. `package-linux.yml` output: the AppImage and its `.sha256`.
3. `installer-test.yml` passed on the setup: install, Doctor, uninstall with "remove everything", and the scan after it. Its report is attached.
4. `browser-tests.yml` passed on the Linux build, with its report attached. A skipped check is listed as skipped.
5. `smoke.yml` with `idle_seconds` of 600 and the privacy gate green. Its report is attached.
6. The notes are made by `python scripts/make-release-notes.py <version> smoke-report.md lifecycle-report.txt`, so they carry only measured facts, and are read against `design/WORDING.md` and `docs/PROOF_MATRIX.md`.
7. The owner's own keyboard and screen reader pass on Windows (`design/TESTING.md`) is recorded.

## Pre-release notes template

```
Painz Browser X.Y.Z (pre-release)
Built on Firefox ESR <version>.

This is an early build. It is not finished and should not be trusted with anything that matters.

What changed: <one short paragraph>
Known problems: <honest list>
How to verify the download: every file has a .sha256 next to it.
```

## If something goes wrong

- A bad release: mark it as a pre-release again, add a warning at the top of its notes, and publish a fixed one. Do not delete a release other people may have downloaded.
- A security problem in a release: follow `SECURITY.md`, publish a fixed build first, then describe the problem.
- A Firefox security update: update `upstream/VERSION` and `upstream/SHA256`, rebase `patches/`, run `check`, then cut a new release. Aim for within a week of Mozilla's release.
