/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Makes the new tab page Painz's own local page (milestone 1.7). It runs once the profile is ready.
// The page ships inside the browser, so opening a tab makes no network request.

const START_URL = "chrome://browser/content/painz/start.html";

export class PainzStartup {
  QueryInterface = ChromeUtils.generateQI(["nsIObserver"]);

  observe(subject, topic) {
    if (topic !== "profile-after-change") {
      return;
    }
    try {
      const { AboutNewTab } = ChromeUtils.importESModule("resource:///modules/AboutNewTab.sys.mjs");
      AboutNewTab.newTabURL = START_URL;
    } catch (ex) {
      console.error("Painz could not set the new tab page:", ex);
    }
    try {
      this.addBurn();
    } catch (ex) {
      console.error("Painz could not add the Burn button:", ex);
    }
    try {
      if (Services.prefs.getBoolPref("painz.tor.enabled", false)) {
        this.addTor();
      }
    } catch (ex) {
      console.error("Painz could not add the Tor window button:", ex);
    }
  }

  // First start only: one tab with the first-run page (milestone 4.5). The answers are applied when the person finishes.
  maybeFirstRun(win) {
    if (Services.prefs.getBoolPref("painz.firstrun.done", false) || this.firstRunShown) {
      return;
    }
    this.firstRunShown = true;
    win.gBrowser.selectedTab = win.gBrowser.addTrustedTab("chrome://browser/content/painz/setup.html?flow=first");
  }

  // The Tor window button, only when the person has turned the Tor feature on (milestone 3.8).
  addTor() {
    const { CustomizableUI } = ChromeUtils.importESModule("resource:///modules/CustomizableUI.sys.mjs");
    const { PainzTor } = ChromeUtils.importESModule("resource:///modules/painz/PainzTor.sys.mjs");
    CustomizableUI.createWidget({
      id: "painz-tor-button",
      type: "button",
      defaultArea: CustomizableUI.AREA_NAVBAR,
      label: "Tor window",
      tooltiptext: "Open a Tor window",
      localized: false,
      onCommand(event) {
        PainzTor.openWindow(event.target.ownerGlobal);
      },
    });
    CustomizableUI.createWidget({
      id: "painz-tor-newid-button",
      type: "button",
      defaultArea: CustomizableUI.AREA_NAVBAR,
      label: "New identity",
      tooltiptext: "New Tor identity: closes Tor tabs, forgets their data and builds new circuits",
      localized: false,
      onCommand(event) {
        PainzTor.newIdentity(event.target.ownerGlobal);
      },
    });
  }

  // The Burn button in the toolbar and Alt+B in every browser window (milestone 3.2).
  addBurn() {
    const { CustomizableUI } = ChromeUtils.importESModule("resource:///modules/CustomizableUI.sys.mjs");
    const { PainzBurn } = ChromeUtils.importESModule("resource:///modules/painz/PainzBurn.sys.mjs");
    CustomizableUI.createWidget({
      id: "painz-burn-button",
      type: "button",
      defaultArea: CustomizableUI.AREA_NAVBAR,
      label: "Burn",
      tooltiptext: "Burn: erase tabs, history, cookies and cache (Alt+B)",
      localized: false,
      onCommand(event) {
        PainzBurn.openDialog(event.target.ownerGlobal);
      },
    });
    Services.obs.addObserver(subject => {
      const win = subject;
      this.maybeFirstRun(win);
      win.addEventListener("keydown", e => {
        if (e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey && e.code === "KeyB") {
          e.preventDefault();
          PainzBurn.openDialog(win);
        }
      });
    }, "browser-delayed-startup-finished");
  }
}
