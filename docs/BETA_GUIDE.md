# Painz Browser beta guide

This page is for people trying the public beta. It says what the beta is, how to install it and check it, what it does not do yet, and how to report a problem. It is written to match `design/WORDING.md`: nothing here is claimed unless it was checked, and each limit is listed.

Status: draft. **No beta exists yet, so there is nothing to download.** The steps below describe the plan and are checked against `design/WORDING.md`. This page becomes the beta page only when the owner publishes a pre-release.

## What the beta is

A pre-release of a browser built on Firefox ESR. It is meant for people who can report problems. It is not the finished 1.0.

## Install on Windows

1. Download `painz-Setup-<version>.exe` and its `.sha256` file from the release page.
2. Check the file. In PowerShell, run `Get-FileHash .\painz-Setup-<version>.exe` and compare the result with the text in the `.sha256` file. If they differ, do not run it.
3. Run it. Windows SmartScreen is expected to warn that the publisher is unknown, because Painz is not code signed and will not be (see "What it does not do"). The checksum in step 2 is how you know the file is the one that was published.
4. Setup is designed to install for your user only, with no administrator rights. That is planned and not yet tested on a real machine.

To remove it, run the setup again and choose Uninstall, or use Apps and features in Windows. The design has setup ask what to do with your data and show what it removed and what it looked at afterwards. This is planned, not yet tested.

## Install on Linux

1. Download `painz-browser-<version>-linux-x86_64.tar.xz` and its `.sha256` file.
2. Check it with `sha256sum -c` against the `.sha256` file.
3. Unpack it and run `firefox` from the unpacked folder. The binary keeps Firefox's file name for now.

## What it does

- Bundles uBlock Origin, which installs on first run (seen installed and active in a test run). That it blocks trackers has not been tested yet, so the beta notes will not say so until it has.
- Is built to make no Mozilla telemetry requests. A short idle capture shows the Mozilla calls gone, but the full ten-minute capture that `design/WORDING.md` requires has not been run, so this stays a design target (see "What was measured").
- Plans a Tor window you turn on. It is not in the first beta unless the release notes say so.

## What it does not do

- It does not make you anonymous. Tor Browser is built for that. If your safety depends on it, use Tor Browser.
- It has no malicious-site protection. Safe Browsing is turned off so no company is asked about the sites you visit. A page that is a known phishing site will not be flagged.
- It updates itself, with your say. Once a day Painz checks its own release page and downloads a newer version in the background, checked against its published SHA-256. It installs only when you choose Restart to update in Settings, About. You can turn the daily check off there. Running a newer setup by hand works too. Your data is kept either way.
- It is not code signed. Windows will show a warning when you run the setup.
- It does not turn on encrypted media (Widevine). Some streaming sites will not play.
- It does not sync. There is no account.
- Add-ons do not update by themselves, and Mozilla's add-on blocklist and certificate revocation lists are not downloaded. That is the cost of making no background calls to Mozilla.

## What was measured

Each release lists, from its own test run: the hosts an idle copy contacted, with how many times, and for how long it was left idle. In the 90 second idle checks so far, the requests seen were uBlock Origin updating its own filter lists from a handful of public hosts. One Mozilla DNS over HTTPS host name still appeared in a log and is being looked into. Those hosts are named in the release notes. If a release contacts anything else, the notes say so.

## Report a problem

Open an issue at https://github.com/p4inz-code/painz-browser/issues with the version, your system, and what happened. Do not include passwords or private pages. Crash reports are never sent for you: you decide what to attach.
