/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Burn (milestone 3.2): close the tabs and erase history, cookies and cache in one step.
// It uses Firefox's own Sanitizer, so it does what "Clear data" does. It never touches passwords, bookmarks, settings
// or files in the Downloads folder. Only items the person ticked are cleared, and the result lists exactly those.

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  Sanitizer: "resource:///modules/Sanitizer.sys.mjs",
});

// What each choice maps to in Firefox's Sanitizer.
export const BURN_ITEMS = {
  tabs: ["sessions", "openWindows"],
  history: ["browsingHistoryAndDownloads"],
  cookies: ["cookiesAndStorage"],
  cache: ["cache"],
  forms: ["formdata"],
};

export const BURN_DEFAULT = ["tabs", "history", "cookies", "cache"];

export const PainzBurn = {
  BURN_ITEMS,
  BURN_DEFAULT,

  // Opens Painz's own confirmation window, so the choice is always shown first.
  openDialog(parentWindow) {
    return Services.ww.openWindow(
      parentWindow || null,
      "chrome://browser/content/painz/burn.html",
      "painz-burn",
      // Tall enough for all five choices, the note and the buttons without scrolling.
      "chrome,dialog=no,centerscreen,width=520,height=660,resizable=no,titlebar=no",
      null
    );
  },

  // Runs Burn for the chosen keys. Returns what it cleared, so a screen can say only that.
  async run(choices = BURN_DEFAULT) {
    const chosen = choices.filter(k => k in BURN_ITEMS);
    const items = [...new Set(chosen.flatMap(k => BURN_ITEMS[k]))];
    // "openWindows" closes every window and opens a fresh one, so it goes last.
    items.sort((a, b) => (a === "openWindows") - (b === "openWindows"));
    const result = { cleared: [], failed: [] };
    if (!items.length) {
      return result;
    }
    try {
      await lazy.Sanitizer.sanitize(items, { ignoreTimespan: true });
      result.cleared = chosen;
    } catch (ex) {
      console.error("Burn failed:", ex);
      result.failed = chosen;
      result.error = String(ex);
    }
    return result;
  },
};
