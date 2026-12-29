/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Onion-Location (milestone 3.9). A site can say it also has an onion address by sending an "Onion-Location" header.
// When the Tor feature is on (painz.tor.enabled), Painz shows an "Onion" button in the toolbar for that page, and the
// button opens the onion address in the Tor window. Nothing is sent anywhere: the header is read from a response the
// browser already received, and nothing happens until the person presses the button.
//
// The rules follow the Tor Project's description of Onion-Location: only an HTTPS page may advertise, and the address
// must be a version 3 onion (56 base32 characters). Anything else is ignored.

const BUTTON_ID = "painz-onion-button";

// The onion address a page advertises, or null if the header must be ignored. Pure, so it has unit tests.
export function onionTarget(header, pageUrl) {
  if (typeof header !== "string" || typeof pageUrl !== "string") {
    return null;
  }
  if (!/^https:\/\//i.test(pageUrl)) {
    return null;
  }
  let u;
  try {
    u = new URL(header.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    return null;
  }
  if (!/^[a-z2-7]{56}\.onion$/.test(u.hostname) || u.username || u.password) {
    return null;
  }
  return u.href;
}

// The part of a page address that identifies the page, so the button follows the page and not a later one.
export const pageKey = spec => String(spec || "").split("#")[0];

export const PainzOnion = {
  targets: new WeakMap(), // browser element -> { page, target }
  started: false,

  init() {
    if (this.started || !Services.prefs.getBoolPref("painz.tor.enabled", false)) {
      return;
    }
    this.started = true;
    const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
    const self = this;
    CustomizableUI.createWidget({
      id: BUTTON_ID,
      type: "button",
      defaultArea: CustomizableUI.AREA_NAVBAR,
      label: "Onion",
      tooltiptext: "This site has an onion address. Open it in the Tor window",
      localized: false,
      onCreated(node) {
        node.hidden = true;
      },
      onCommand(event) {
        const win = event.target.documentGlobal;
        const entry = self.targets.get(win.gBrowser.selectedBrowser);
        if (entry) {
          ChromeUtils.importESModule("resource:///modules/painz/PainzTor.sys.mjs").PainzTor.openWindow(win, entry.target);
        }
      },
    });
    Services.obs.addObserver(this, "http-on-examine-response");
    Services.obs.addObserver({ observe: win => this.watchWindow(win) }, "browser-delayed-startup-finished");
    for (const win of Services.wm.getEnumerator("navigator:browser")) {
      if (win.gBrowserInit?.delayedStartupFinished) {
        this.watchWindow(win);
      }
    }
  },

  watchWindow(win) {
    const refresh = () => this.refresh(win);
    win.gBrowser.tabContainer.addEventListener("TabSelect", refresh);
    win.gBrowser.addTabsProgressListener({
      onLocationChange: browser => {
        if (browser === win.gBrowser.selectedBrowser) {
          refresh();
        }
      },
    });
    refresh();
  },

  // Show the button only for the page that sent the header, and never inside the Tor window's own container.
  refresh(win) {
    const node = win.document.getElementById(BUTTON_ID);
    if (!node) {
      return;
    }
    const browser = win.gBrowser.selectedBrowser;
    const entry = this.targets.get(browser);
    const here = pageKey(browser.currentURI?.spec);
    const inTor = win.gBrowser.selectedTab.userContextId === this.torContextId();
    node.hidden = !(entry && entry.page === here) || inTor;
  },

  torContextId() {
    try {
      const { ContextualIdentityService } = ChromeUtils.importESModule("resource://gre/modules/ContextualIdentityService.sys.mjs");
      const { TOR_CONTAINER_NAME } = ChromeUtils.importESModule("resource:///modules/painz/PainzTor.sys.mjs");
      const id = ContextualIdentityService.getPublicIdentities().find(i => i.name === TOR_CONTAINER_NAME);
      return id ? id.userContextId : -1;
    } catch {
      return -1;
    }
  },

  observe(subject) {
    let channel;
    try {
      channel = subject.QueryInterface(Ci.nsIHttpChannel);
    } catch {
      return;
    }
    const li = channel.loadInfo;
    if (!li || li.externalContentPolicyType !== Ci.nsIContentPolicy.TYPE_DOCUMENT) {
      return;
    }
    let header;
    try {
      header = channel.getResponseHeader("Onion-Location");
    } catch {
      return; // no header: the usual case
    }
    const target = onionTarget(header, channel.URI.spec);
    const browser = li.browsingContext?.top?.embedderElement;
    if (!target || !browser) {
      return;
    }
    this.targets.set(browser, { page: pageKey(channel.URI.spec), target });
    if (browser.documentGlobal?.gBrowser) {
      // The location changes after this response; refresh then too, so the button matches the page now shown.
      browser.documentGlobal.setTimeout(() => this.refresh(browser.documentGlobal), 0);
    }
  },
};
