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
  }
}
