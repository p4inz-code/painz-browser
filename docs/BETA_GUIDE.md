# Painz Browser beta guide

This page is for people trying the public beta. It says what the beta is, how to install and check it, what to try, what it does not do yet, and how to report a problem. It follows `design/WORDING.md`: nothing here is claimed unless it was checked, and each limit is listed.

Status: ready for the first beta, 0.1.0-beta.1. **Nothing can be downloaded until the owner publishes the pre-release.**

## What the beta is

A pre-release of a browser built on Firefox ESR 153.9. It is for people who can report problems. It is not the finished 1.0.

## Install on Windows

1. Download `painz-Setup-0.1.0-beta.1.exe` and its `.sha256` file from the release page.
2. Check the file. In PowerShell, run `Get-FileHash .\painz-Setup-0.1.0-beta.1.exe` and compare the result with the text in the `.sha256` file. If they differ, do not run it.
3. Run it. Windows SmartScreen will warn that the publisher is unknown, because Painz is not code signed. Choose More info, then Run anyway. The checksum in step 2 is how you know the file is the one that was published.
4. Setup installs for your user only and needs no administrator rights. It lets you add a desktop shortcut, start Painz with Windows, make it your default browser and turn on the Tor features.

To remove it, run the setup again and choose Uninstall, or use Apps and features. Setup asks what to do with your data, then shows what it removed and what it looked at.

## Install on Linux

The AppImage is the easiest way.

1. Download `painz-browser-0.1.0-beta.1-linux-x86_64.AppImage` and its `.sha256` file.
2. Check it with `sha256sum -c painz-browser-0.1.0-beta.1-linux-x86_64.AppImage.sha256`.
3. Make it runnable with `chmod +x` and start it. The in-app updater can replace an AppImage by itself.

There is also a `.tar.xz` archive. Unpack it and start the program in the unpacked folder. The updater can not replace an archive install, so it shows the release page instead.

## What to try

- The first-run page: pick a privacy level, a look, a search engine, and import from Chrome, Firefox or Brave if you like.
- Ordinary browsing with vertical tabs, a few of your usual sites, and the palettes in Settings.
- Burn: choose what to erase and check that it did.
- The protection button on a site: Standard, Strict and Maximum, and what breaks.
- Tor in a tab: type an onion address, or press the Tor button on a page. Open the circuit panel, try New identity. "New Tor window" is in the command palette (`Ctrl+K`).
- Settings, About: Check for updates.
- On Windows, Painz Setup's Doctor: run the checks.
- Only a keyboard: can you reach and use everything? With a screen reader, does everything have a name?

## What it does

- uBlock Origin is built in and on. In the browser tests, known ad requests were blocked.
- No telemetry. A fresh copy was left idle for ten minutes and its requests were captured. Every host it contacted was uBlock Origin updating its own filter lists. The release notes list them.
- A Tor window, when you turn the Tor features on. In the browser tests it went through Tor, opened onion addresses, refused to load when tor was stopped, and gave each site its own circuit. It has its own accent colour so you can tell it apart.
- It updates itself, with your say. Once a day, after the first-run page, Painz asks its own release page on github.com whether there is a newer version. It downloads it in the background and checks it against its published SHA-256. It installs only when you choose Restart to update in Settings, About. You can turn the daily check off there. Running a newer setup by hand works too. Your data is kept either way.

## What it does not do

- It does not make you anonymous. Tor Browser is built for that. If your safety depends on it, use Tor Browser.
- It has no malicious-site protection. Safe Browsing is turned off so no company is asked about the sites you visit. A known phishing site will not be flagged.
- It is not code signed. Windows warns when you run the setup.
- It does not turn on encrypted media (Widevine). Some streaming sites will not play.
- It does not sync. There is no account.
- Add-ons do not update by themselves, and Mozilla's add-on blocklist and certificate revocation lists are not downloaded. That is the cost of making no background calls to Mozilla.
- There is no macOS build yet.

## Report a problem

Use the beta bug form: https://github.com/p4inz-code/painz-browser/issues/new?template=beta_bug.yml. It asks for the version (Settings, About), your system and the steps. On Windows, Painz Setup's Doctor has Copy report and Report a problem buttons; paste the report into the form after reading it. Do not include passwords or private pages. Painz never sends a crash report for you: you decide what to attach. A security problem goes to the private form, never to a public issue: https://github.com/p4inz-code/painz-browser/security/advisories/new
