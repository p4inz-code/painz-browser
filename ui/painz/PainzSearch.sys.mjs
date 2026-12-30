/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The hidden onion search group (milestone 1.8). The mainstream engines come from the policy in
// config/distribution/policies.json. These two are added only when the person has turned the Tor feature on
// (painz.tor.enabled), and they only open in a Tor window.
//
// The addresses were checked against several public lists on 2026-12-07. Copies of onion sites circulate, so each release
// has to check them again against the engines' own sites (duckduckgo.com and ahmia.fi) before they are kept.

export const ONION_ENGINES = [
  {
    name: "DuckDuckGo Onion",
    url: "https://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion/?q={searchTerms}",
  },
  {
    name: "Ahmia",
    url: "http://juhanurmihxlp77nkq76byazcldy2hlmovfu2epvl5ankdibsot4csyd.onion/search/?q={searchTerms}",
  },
];

// A version 3 onion host name is 56 characters of base32 followed by .onion.
export const isOnionUrl = u => /^https?:\/\/[a-z2-7]{56}\.onion\//.test(u) && u.includes("{searchTerms}");

export const PainzSearch = {
  // Makes the list follow the setting: adds the two engines when the Tor feature is on and takes them out when it is off.
  // The search service keeps engines between starts, so switching the feature off has to remove them.
  async syncOnionEngines() {
    const on = Services.prefs.getBoolPref("painz.tor.enabled", false);
    const { SearchService } = ChromeUtils.importESModule("moz-src:///toolkit/components/search/SearchService.sys.mjs");
    await SearchService.init();
    const changed = [];
    for (const e of ONION_ENGINES) {
      const engine = SearchService.getEngineByName(e.name);
      if (on && !engine) {
        await SearchService.addUserEngine({ name: e.name, url: e.url, alias: "" });
        changed.push(e.name);
      } else if (!on && engine) {
        await SearchService.removeEngine(engine, SearchService.CHANGE_REASON.USER);
        changed.push(e.name);
      }
    }
    return changed;
  },

  // One change at a time, so switching on and off quickly ends in the state of the last switch.
  follow() {
    const run = () => {
      this.pending = (this.pending || Promise.resolve()).then(() => this.syncOnionEngines()).catch(e => console.error("Painz onion engines:", e));
    };
    Services.prefs.addObserver("painz.tor.enabled", run);
    run();
  },
};
