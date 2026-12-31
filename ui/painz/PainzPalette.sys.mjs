/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The command palette (milestone 2.9), opened with Ctrl+K. A list of actions you can type to filter and run from the
// keyboard. Every action is something the browser already does. The list and the filter are pure and tested outside the
// browser (scripts/test-painz.mjs).

import { PRESETS } from "./PainzPresets.sys.mjs";

// id, the words shown, and extra words that also match.
export function commandList({ tor = false } = {}) {
  const list = [
    ["tab.new", "New tab", "open"],
    ["window.new", "New window", "open"],
    ["page.reload", "Reload this page", "refresh"],
    ["burn", "Burn: erase tabs, history, cookies and cache", "clear forget delete privacy"],
    ["settings", "Painz settings", "preferences options appearance theme"],
    ["settings.firefox", "Browser settings page (about:preferences)", "preferences options"],
    ["tabs.vertical", "Switch tab layout: vertical or horizontal", "sidebar tabs"],
    ["downloads", "Downloads", "files"],
    ["history", "History", "visited"],
    ["bookmarks", "Bookmarks", "favourites favorites"],
    ["theme.corners", "Toggle cut tab corners", "shape tabs square"],
    ["theme.motion", "Toggle reduce motion", "animation accessibility"],
  ];
  for (const [key, p] of Object.entries(PRESETS)) {
    list.push([`theme.${key}`, `Palette: ${p.name}`, "colour color theme look"]);
  }
  list.push(["tor.tab", "Use Tor in this tab", "onion private"]);
  list.push(["tor.window", "New Tor window", "onion private"]);
  if (tor) {
    list.push(["tor.newid", "New Tor identity", "onion circuits"]);
  }
  return list.map(([id, label, words]) => ({ id, label, words }));
}

// Every word you type must appear in the label or its extra words, in any order, ignoring case.
export function filterCommands(list, query) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) {
    return list;
  }
  return list.filter(c => {
    const hay = `${c.label} ${c.words}`.toLowerCase();
    return terms.every(t => hay.includes(t));
  });
}

export const PainzPalette = {
  open(parentWindow) {
    return Services.ww.openWindow(
      parentWindow || null,
      "chrome://browser/content/painz/palette.html",
      "painz-palette",
      "chrome,dialog=no,centerscreen,width=620,height=420,resizable=no,titlebar=no,alwaysRaised",
      null
    );
  },

  commands() {
    return commandList({ tor: Services.prefs.getBoolPref("painz.tor.enabled", false) });
  },

  async run(win, id) {
    const open = (url) => { win.gBrowser.selectedTab = win.gBrowser.addTrustedTab(url); };
    const T = ChromeUtils.importESModule("resource:///modules/painz/PainzTheme.sys.mjs");
    if (id === "tab.new") {
      win.BrowserCommands.openTab();
    } else if (id === "window.new") {
      win.OpenBrowserWindow();
    } else if (id === "page.reload") {
      win.gBrowser.reload();
    } else if (id === "burn") {
      ChromeUtils.importESModule("resource:///modules/painz/PainzBurn.sys.mjs").PainzBurn.openDialog(win);
    } else if (id === "settings") {
      open("chrome://browser/content/painz/settings.html");
    } else if (id === "settings.firefox") {
      open("about:preferences");
    } else if (id === "tabs.vertical") {
      Services.prefs.setBoolPref("sidebar.revamp", true);
      Services.prefs.setBoolPref("sidebar.verticalTabs", !Services.prefs.getBoolPref("sidebar.verticalTabs", false));
    } else if (id === "downloads") {
      open("about:downloads");
    } else if (id === "history") {
      open("about:history");
    } else if (id === "bookmarks") {
      open("chrome://browser/content/places/places.xhtml");
    } else if (id === "theme.corners") {
      const st = T.PainzTheme.get();
      T.PainzTheme.set({ tabs: { cut: !st.tabs.cut } });
    } else if (id === "theme.motion") {
      T.PainzTheme.set({ reduceMotion: !T.PainzTheme.get().reduceMotion });
    } else if (id.startsWith("theme.")) {
      T.PainzTheme.set({ preset: id.slice(6), accent: null, cut: null, pal: {} });
    } else if (id === "tor.tab") {
      ChromeUtils.importESModule("resource:///modules/painz/PainzTor.sys.mjs").PainzTor.useTor(win);
    } else if (id === "tor.window") {
      ChromeUtils.importESModule("resource:///modules/painz/PainzTor.sys.mjs").PainzTor.openWindow(win);
    } else if (id === "tor.newid") {
      ChromeUtils.importESModule("resource:///modules/painz/PainzTor.sys.mjs").PainzTor.newIdentity(win);
    }
  },
};
