# Settings map

Where every section of Firefox ESR 153.8's settings page goes in Painz. The list of sections comes from the real source (`browser/components/preferences/config/` and `preferences.xhtml`), not from memory. "Kept" means the page stays and is restyled. "Replaced" means Painz has its own page. "Removed" means the section is hidden and its prefs are locked off.

| Firefox section | Painz | Why |
|---|---|---|
| General | Kept, split in three: General, Tabs and browsing, and Network and Tor | The connection dialog becomes the Network and Tor page, because per-workspace routes are a core feature. |
| Home | Replaced by Start page | Our start page is local and has no remote content. |
| Search | Kept | The engine list is ours: mainstream engines, plus a hidden onion group that appears only with the Tor setting. |
| Privacy and Security | Kept, and made the main page | Tracker blocking becomes the Shield levels. Safe Browsing is replaced by a plain notice that it is off (decision 42). The Firefox data collection section is removed. DNS over HTTPS is removed. HTTPS-only, cookies, permissions and the Burn settings stay. |
| Sync | Removed | There is no sync or account in 1.0 (open item O4). |
| Containers | Replaced by Workspaces | Same engine feature, our name and switcher. Each workspace can have its own connection. |
| Tabs and browsing | Kept | Vertical tabs and split view are Firefox's own features and are restyled, not rebuilt. |
| Downloads | Kept | Folder choice and the ask-every-time option. |
| Passwords and autofill | Kept | The login manager stays. Autofill for addresses and cards is off by default. |
| Permissions and data | Kept | Site permissions, cookies and stored data, with the Burn page linked. |
| Languages | Kept | Browser and page languages. English only until Sprint 5. |
| Translations | Kept, marked planned | The translation engine runs on the device. It is checked in Sprint 5 before it is shown. |
| Accessibility | Kept and extended | Adds reduce motion, text size, high contrast and the dyslexia-friendly font from the prototype. |
| Appearance | Replaced by the Theme engine | Eight palettes, accent, corner cut, text size and density. |
| AI features | Removed | The `GenerativeAI` policy is set, nothing is hidden by accident. |
| Firefox Labs and experimental | Removed | No experiments. |
| More from Mozilla | Removed | Promotion has no place here. |
| About Firefox | Replaced by About Painz | Shows the version, the Firefox ESR version it is built on, the licence and where the source is. It has an Updates section: the update state, Check for updates, a real progress bar while downloading, Restart to update, and the switch for the daily check (decision 54). |

## Rules

- A setting that is locked by the privacy layer is shown as read-only with a short line that says why, never hidden without a trace.
- Every Painz setting writes a real pref and is tested by reading the pref back (Sprint 2, milestone 2.7).
- The search box on the page keeps working and finds Painz's own wording.
