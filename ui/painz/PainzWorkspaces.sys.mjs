/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Workspaces (milestone 2.5). A workspace is a Firefox container: it keeps its own cookies, logins and site data apart
// from the others, so work and personal never mix. "Default" is the one with no container (it was called Personal, which
// clashed with Firefox's own built-in Personal container). The Tor window's own
// container is not listed here. The pure helpers are tested outside the browser.

export const COLORS = ["blue", "turquoise", "green", "yellow", "orange", "red", "pink", "purple"];
const TOR_NAME = "Painz Tor";
const NAME_RE = /^[^\s<>][^<>]{0,31}$/;

export function validName(name) {
  return typeof name === "string" && NAME_RE.test(name.trim());
}

// The list shown to the person: Default first, then each container, never the Tor one. Firefox's built-in containers
// have no name field, only a translation id, so their label comes from labelOf (ContextualIdentityService).
export function listFrom(identities, labelOf = () => "") {
  const rest = identities
    .map(i => ({ id: i.userContextId, name: i.name || labelOf(i.userContextId) || "Workspace " + i.userContextId, color: i.color }))
    .filter(i => i.name !== TOR_NAME);
  return [{ id: 0, name: "Default", color: "default" }, ...rest];
}

export const PainzWorkspaces = {
  service() {
    return ChromeUtils.importESModule("resource://gre/modules/ContextualIdentityService.sys.mjs").ContextualIdentityService;
  },
  list() {
    const svc = this.service();
    return listFrom(svc.getPublicIdentities(), id => svc.getUserContextLabel(id));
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
