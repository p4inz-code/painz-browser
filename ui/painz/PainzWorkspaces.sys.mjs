/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Workspaces (milestone 2.5). A workspace is a Firefox container: it keeps its own cookies, logins and site data apart
// from the others, so work and personal never mix. "Personal" is the default, with no container. The Tor window's own
// container is not listed here. The pure helpers are tested outside the browser.

export const COLORS = ["blue", "turquoise", "green", "yellow", "orange", "red", "pink", "purple"];
const TOR_NAME = "Painz Tor";
const NAME_RE = /^[^\s<>][^<>]{0,31}$/;

export function validName(name) {
  return typeof name === "string" && NAME_RE.test(name.trim());
}

// The list shown to the person: Personal first, then each container, never the Tor one.
export function listFrom(identities) {
  const rest = identities.filter(i => i.name !== TOR_NAME).map(i => ({ id: i.userContextId, name: i.name, color: i.color }));
  return [{ id: 0, name: "Personal", color: "default" }, ...rest];
}

export const PainzWorkspaces = {
  service() {
    return ChromeUtils.importESModule("resource://gre/modules/ContextualIdentityService.sys.mjs").ContextualIdentityService;
  },
  list() {
    return listFrom(this.service().getPublicIdentities());
  },
  create(name, color) {
    if (!validName(name)) {
      throw new Error("Choose a name of up to 32 characters.");
    }
    return this.service().create(name.trim(), "circle", COLORS.includes(color) ? color : "blue");
  },
  remove(id) {
    return this.service().remove(id);
  },
  // Opens a new tab in the workspace and selects it.
  openTab(win, id, url = "about:blank") {
    const tab = win.gBrowser.addTab(url, {
      userContextId: id,
      triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal(),
    });
    win.gBrowser.selectedTab = tab;
    return tab;
  },
};
