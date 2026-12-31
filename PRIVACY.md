# Privacy

**Painz Browser** is built by **Atharva Patil (`p4inz-code`)** with a strict **zero-telemetry** rule.

> The public beta is not published yet. The build that was tested as beta 1 was left alone for ten minutes and its network traffic was recorded. No Mozilla service was contacted. The result is on the [website](https://p4inz-code.github.io/painz-browser/privacy.html).

## What Painz Browser will not do
- No telemetry, ever. No usage data, no health reports, no experiments, no studies, no crash reports sent on their own.
- No accounts. No sign-up and no login to use the browser.
- No ads, no sponsored tiles, no search-revenue deals. The project is funded by donations.
- No remote content on the new tab page. The start page is a local page with a search box and your shortcuts.
- No AI features that send what you browse anywhere. If AI ever arrives it will be optional and run on your device.

## What it will do on the network
- Update check. Once a day, after the first-run page is finished, Painz asks GitHub for its own list of releases (`api.github.com/repos/p4inz-code/painz-browser/releases`), with no cookies. When a newer version is found it is downloaded from GitHub's release download hosts and checked against its published SHA-256. You can turn the check off in Settings, About, and check by hand there instead. It sends nothing about you beyond what any web request sends, such as your IP address to GitHub. Nothing is installed until you choose Restart to update.
- Web requests you make. Pages you visit, and the search engine you choose, see what any website sees.
- Extensions. If you install one from addons.mozilla.org, that request goes to Mozilla.
- Crash reports are manual. If the browser crashes, you may choose to send a report. Nothing is sent unless you choose to.
- Widevine (DRM video) is off and locked, so Google's module is never downloaded. Some streaming sites do not play.
- uBlock Origin updates its filter lists from the hosts that publish them.

## Network modes
- Normal windows connect directly. Your IP address is visible to the sites you visit.
- Tor tabs and Tor windows route through the Tor network. Sites see a Tor exit address, not yours. See "What it is not" in the [README](README.md) before relying on this for anonymity.
- Custom profiles use a proxy or VPN you supply.

## What stays on your machine
History, bookmarks, passwords (encrypted, with an optional master password), cookies and settings are stored in your profile folder only. Private windows, Tor windows and Tor tabs leave nothing in the history. What sites store in Tor tabs is deleted when the last one closes. The **Burn** button wipes everything at once.

## Known gaps
- Safe Browsing is off and locked, so no company is asked about the sites you visit. It also means that Painz does not warn you about a known phishing site.
- Add-ons do not update by themselves, and Mozilla's add-on blocklist and certificate revocation lists are not downloaded.
