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
  async ensureOnionEngines() {
    if (!Services.prefs.getBoolPref("painz.tor.enabled", false)) {
      return [];
    }
    const { SearchService } = ChromeUtils.importESModule("moz-src:///toolkit/components/search/SearchService.sys.mjs");
    await SearchService.init();
    const added = [];
    for (const e of ONION_ENGINES) {
      if (!SearchService.getEngineByName(e.name)) {
        await SearchService.addUserEngine({ name: e.name, url: e.url, alias: "" });
        added.push(e.name);
      }
    }
    return added;
  },
};
