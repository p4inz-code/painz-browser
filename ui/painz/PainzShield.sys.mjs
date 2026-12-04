/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Per-site fingerprinting levels (milestone 3.1). Firefox already supports per-site fingerprinting overrides through
// the pref privacy.fingerprintingProtection.granularOverrides: a JSON array of { firstPartyDomain, overrides }.
// Painz keeps that list and gives each site one of three levels. The pure functions have no browser dependency, so
// they are tested outside the browser (scripts/test-painz.mjs).

const PREF = "privacy.fingerprintingProtection.granularOverrides";

// Level -> override string. "standard" is the default and writes nothing.
// "strict" protects everything except the settings that people with accessibility needs rely on, so turning it on
// does not undo their dark mode, reduced motion or contrast choices. "torlevel" protects everything, and says so.
export const LEVELS = {
  standard: null,
  strict: "+AllTargets,-CSSPrefersColorScheme,-CSSPrefersReducedMotion,-CSSPrefersContrast,-WindowDevicePixelRatio",
  torlevel: "+AllTargets",
};

const DOMAIN_RE = /^(?!-)[A-Za-z0-9-]{1,63}(?<!-)(\.(?!-)[A-Za-z0-9-]{1,63}(?<!-))+$/;

export function parseList(json) {
  try {
    const v = JSON.parse(json || "[]");
    return Array.isArray(v) ? v : [];
  } catch (e) {
    return [];
  }
}

export function levelOf(list, domain) {
  const e = list.find(x => x.firstPartyDomain === domain && !x.thirdPartyDomain);
  if (!e) {
    return "standard";
  }
  const found = Object.entries(LEVELS).find(([, s]) => s === e.overrides);
  return found ? found[0] : "custom";
}

// Returns the new list. Only Painz's own entries (no third-party domain) for this site are replaced.
export function withLevel(list, domain, level) {
  if (!DOMAIN_RE.test(domain)) {
    throw new Error(`Not a site name: ${domain}`);
  }
  if (!(level in LEVELS)) {
    throw new Error(`Unknown level: ${level}`);
  }
  const rest = list.filter(x => !(x.firstPartyDomain === domain && !x.thirdPartyDomain));
  if (LEVELS[level] === null) {
    return rest;
  }
  return [...rest, { firstPartyDomain: domain, overrides: LEVELS[level] }];
}

export const PainzShield = {
  LEVELS,
  getLevel(domain) {
    return levelOf(parseList(Services.prefs.getStringPref(PREF, "[]")), domain);
  },
  setLevel(domain, level) {
    const next = withLevel(parseList(Services.prefs.getStringPref(PREF, "[]")), domain, level);
    Services.prefs.setStringPref(PREF, JSON.stringify(next));
    return next;
  },
};
