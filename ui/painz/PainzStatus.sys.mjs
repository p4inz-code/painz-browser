/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The status bar (milestone 2.9): a thin bar under the page that says, for the current tab, the fingerprinting level that
// applies and whether the tab goes through Tor. It shows only what is known. It has no tracker count, because nothing
// measures one yet, and it never prints a number it did not read.

import { levelOf, parseList, LEVELS } from "./PainzShield.sys.mjs";

const NS = "http://www.w3.org/1999/xhtml";
const LABELS = { standard: "Standard protection", strict: "Strict protection", torlevel: "Maximum protection", tor: "Tor tab" };

// Pure: the words for the bar, from the site, the saved overrides and the container. Tested outside the browser.
export function statusFor({ host, list, globalOverrides, torContainer }) {
  const site = host ? levelOf(list, host) : "standard";
  let fp = site;
  if (site === "standard") {
    const g = Object.entries(LEVELS).find(([, s]) => (s || "") === (globalOverrides || ""));
    fp = g ? g[0] : "custom";
  }
  return { fp, net: torContainer ? "tor" : "direct", level: site };
}

export const PainzStatus = {
  attach(win) {
    const doc = win.document;
    if (doc.getElementById("painz-statusbar") || !doc.getElementById("browser")) {
      return;
    }
    const bar = doc.createElementNS(NS, "div");
    bar.id = "painz-statusbar";
    bar.setAttribute("role", "status");
    bar.setAttribute("aria-label", "Protection status for this tab");
    const mk = id => {
      const s = doc.createElementNS(NS, "span");
      s.id = id;
      bar.appendChild(s);
      return s;
    };
    const fp = mk("painz-status-fp");
    const net = mk("painz-status-net");
    const spacer = doc.createElementNS(NS, "span");
    spacer.style.flex = "1";
    bar.appendChild(spacer);
    const clock = mk("painz-status-time");
    doc.getElementById("browser").after(bar);

    const update = () => {
      try {
        const b = win.gBrowser.selectedBrowser;
        const uri = b.currentURI;
        const host = uri && /^https?$/.test(uri.scheme) ? uri.host : "";
        const tab = win.gBrowser.selectedTab;
        const s = statusFor({
          host,
          list: parseList(Services.prefs.getStringPref("privacy.fingerprintingProtection.granularOverrides", "[]")),
          globalOverrides: Services.prefs.getStringPref("privacy.fingerprintingProtection.overrides", ""),
          torContainer: !!tab.userContextId && tab.userContextId === ChromeUtils.importESModule("resource:///modules/painz/PainzTor.sys.mjs").PainzTor.containerId,
        });
        // Each mode has its own badge (shield button and status bar), so anyone can tell at a glance which one is on.
        const mode = s.net === "tor" ? "tor" : s.fp;
        fp.textContent = LABELS[mode] || "Custom protection";
        net.textContent = s.net === "tor" ? "Through Tor" : "Not through Tor";
        bar.dataset.net = s.net;
        doc.documentElement.setAttribute("painz-level", mode);
        // The whole window takes Tor's accent while a Tor tab is in front, so it is never mistaken for an ordinary one.
        doc.documentElement.toggleAttribute("painz-tor-tab", s.net === "tor");
        doc.getElementById("painz-tor-button")?.setAttribute("tooltiptext", s.net === "tor" ? "This tab uses Tor. Show its circuit" : "Use Tor in this tab");
      } catch (e) {}
    };
    const tick = () => {
      const d = new Date();
      clock.textContent = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    };
    win.gBrowser.tabContainer.addEventListener("TabSelect", update);
    win.gBrowser.addTabsProgressListener({ onLocationChange: update });
    Services.prefs.addObserver("privacy.fingerprintingProtection.granularOverrides", { observe: update });
    Services.prefs.addObserver("privacy.fingerprintingProtection.overrides", { observe: update });
    update();
    tick();
    win.setInterval(tick, 30000);
  },
};
