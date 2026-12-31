/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Tor daemon manager and the Tor window (milestones 3.7 to 3.9).
//
// The tor program is the Tor Project's own, pinned by version and SHA-256 (upstream/TOR) and placed in "tor/" beside
// the browser. Painz starts it only when the person asks for a Tor window, keeps its data in the profile, and stops
// it when the last Tor window closes.
//
// A Tor window is a window whose tabs all belong to one container. A proxy filter sends every request from that
// container through Tor's SOCKS port and lets the proxy resolve host names, so DNS does not leave through the normal
// network. If Tor is not running, the filter points at a closed port, so the container cannot connect directly: it
// fails closed, never open.
//
// What this does not do: it does not make Painz as anonymous as Tor Browser (design/WORDING.md).

export const TOR_CONTAINER_NAME = "Painz Tor";
const READY_LINE = /Bootstrapped 100%/;
const SOCKS_LINE = /Socks listener listening on port (\d+)|Opened Socks listener connection \(ready\) on (?:\[?[0-9a-f.:]+\]?):(\d+)/i;

// Pure: reads Tor's own log and says what it shows. Tested outside the browser.
export function readTorLog(text) {
  const port = (text.match(SOCKS_LINE) || []).slice(1).find(Boolean);
  return { ready: READY_LINE.test(text), socksPort: port ? Number(port) : null };
}

export function makeTorrc({ dataDir, logFile, geoip, geoip6, controlPortFile, cookieFile, ownerPid }) {
  // The control port is only for the circuit panel: it listens on 127.0.0.1 and needs the cookie in the profile.
  const control = controlPortFile && cookieFile
    ? ["ControlPort auto", "CookieAuthentication 1", `CookieAuthFile ${cookieFile}`, `ControlPortWriteToFile ${controlPortFile}`]
    : ["ControlPort 0"];
  return [
    `DataDirectory ${dataDir}`,
    "SocksPort auto",
    ...control,
    "ClientOnly 1",
    "AvoidDiskWrites 1",
    `Log notice file ${logFile}`,
    // tor runs without a window, so it must not outlive Painz: it checks that this process exists and stops when it is gone.
    ownerPid ? `__OwningControllerProcess ${ownerPid}` : "",
    geoip ? `GeoIPFile ${geoip}` : "",
    geoip6 ? `GeoIPv6File ${geoip6}` : "",
  ].filter(Boolean).join("\n") + "\n";
}

// The SOCKS user name and password for a site. tor builds a separate circuit for every different pair, so each site gets
// its own circuit, a new identity gets new ones for all, and "New circuit for this site" gets a new one for one site.
export function socksAuth(site, identity, siteRound) {
  return { user: site || "painz-other", pass: `${identity || "0"}:${siteRound || 0}` };
}

// Addresses on this computer or its own network. Tor never carries them, and Firefox reaches this computer without asking a
// proxy, so a site in a Tor window could look for programs that run here.
export function isLocalHost(host) {
  const h = String(host || "").toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  return /^(localhost|.+\.localhost|.+\.local)$/.test(h) || /^(0|10|127)(\.\d{1,3}){3}$/.test(h) || /^(169\.254|192\.168|172\.(1[6-9]|2\d|3[01]))(\.\d{1,3}){2}$/.test(h)
    || h === "::" || h === "::1" || /^(::ffff:|f[cd][0-9a-f]{2}:|fe[89ab][0-9a-f]:)/.test(h);
}

const STARTING_TEXT = "Starting Tor. This can take a minute or two.";
const START_ERRORS = {
  "PZ-TOR-01": "Tor is not part of this copy of Painz.",
  "PZ-TOR-02": "Tor stopped while it was starting. Press Tor window to try again.",
  "PZ-TOR-04": "Tor stopped. Nothing was sent without it. Press Tor window to start it again.",
  "PZ-TOR-03": "Tor could not connect in two minutes. Check your connection, then press Tor window to try again.",
};

export const PainzTor = {
  proc: null,
  starting: null, // the start under way, shared by everyone who asks for tor meanwhile
  opening: new Map(), // address -> the Tor window being opened for it, so a second press does not open a second one
  renewing: null, // the new identity under way
  identity: String(Math.floor(Math.random() * 1e12)),
  siteRounds: new Map(),
  socksPort: null,
  filter: null,
  containerId: null,
  restarts: [], // when tor was started again after it ended by itself

  get running() {
    return !!this.proc?.isRunning && !!this.socksPort; // tor can also end on its own
  },

  dataDir() {
    return PathUtils.join(Services.dirsvc.get("ProfD", Ci.nsIFile).path, "painz-tor");
  },
  controlPortFile() {
    return PathUtils.join(this.dataDir(), "control-port");
  },
  cookieFile() {
    return PathUtils.join(this.dataDir(), "control-cookie");
  },

  // The site a request belongs to: the page's own site for a page load, else the site of the tab's top page.
  siteFor(channel) {
    const base = uri => {
      try {
        return Services.eTLD.getBaseDomain(uri);
      } catch (e) {
        return uri?.host || "";
      }
    };
    try {
      const li = channel.loadInfo;
      if (li.externalContentPolicyType === Ci.nsIContentPolicy.TYPE_DOCUMENT) {
        return base(channel.URI);
      }
      // A request made by the top page itself belongs to that page's site, even while a navigation is still committing.
      const bc = li.browsingContext;
      if (bc && bc === bc.top && li.loadingPrincipal?.baseDomain) {
        return li.loadingPrincipal.baseDomain;
      }
      const top = bc?.top?.currentWindowGlobal?.documentPrincipal;
      if (top?.baseDomain) {
        return top.baseDomain;
      }
      return li.loadingPrincipal?.baseDomain || "";
    } catch (e) {
      return "";
    }
  },

  // Whether a request comes from a tab in a Tor window, whatever container that tab is in.
  inTorWindow(channel) {
    try {
      const top = channel.loadInfo.browsingContext?.top;
      const win = top?.embedderElement?.documentGlobal;
      return !!win?.document?.documentElement?.hasAttribute("painz-tor");
    } catch (e) {
      return false;
    }
  },

  // A Tor window holds only Tor tabs. An ordinary tab opened in it (the + button, Ctrl+T, a tab dragged in) is replaced
  // at once by a Tor tab with the same address. Links opened from a Tor tab are already Tor tabs.
  guardWindow(win, id) {
    win.gBrowser.tabContainer.addEventListener("TabOpen", e => {
      const plain = e.target;
      if (plain.userContextId === id) {
        return;
      }
      const { setTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");
      setTimeout(() => {
        if (!plain.isConnected) {
          return;
        }
        let url = "about:blank";
        try {
          const spec = plain.linkedBrowser.currentURI?.spec;
          if (spec && !/^about:(blank|newtab|home)$/.test(spec)) {
            url = spec;
          }
        } catch (ex) {}
        const tor = win.gBrowser.addTab(url, { userContextId: id, triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
        if (win.gBrowser.selectedTab === plain) {
          win.gBrowser.selectedTab = tor;
        }
        win.gBrowser.removeTab(plain);
      }, 0);
    });
  },

  // A fresh circuit for one site: its next request uses a new SOCKS password, so tor builds a new circuit for it.
  newCircuitForSite(site) {
    this.siteRounds.set(site, (this.siteRounds.get(site) || 0) + 1);
  },

  torPath() {
    const gre = Services.dirsvc.get("GreD", Ci.nsIFile);
    const f = gre.clone();
    f.append("tor");
    f.append(Services.appinfo.OS === "WINNT" ? "tor.exe" : "tor");
    return f;
  },

  // Starts tor and waits until it says it is ready. Returns { ok, socksPort } or { ok: false, error }. There is only ever
  // one start under way: a second call while tor is starting waits for the same one.
  start(timeoutMs = 120000) {
    if (this.starting) {
      return this.starting;
    }
    if (this.running) {
      return Promise.resolve({ ok: true, socksPort: this.socksPort });
    }
    const mine = this.launch(timeoutMs, () => this.starting === mine).finally(() => {
      if (this.starting === mine) {
        this.starting = null;
      }
    });
    this.starting = mine;
    return mine;
  },

  // current() is false once stop() was called, or another start took over.
  async launch(timeoutMs, current) {
    const stopped = { ok: false, error: "PZ-TOR-02", message: "tor stopped while starting." };
    const exe = this.torPath();
    if (!exe.exists()) {
      return { ok: false, error: "PZ-TOR-01", message: "The tor program is not part of this build." };
    }
    const dataDir = this.dataDir();
    const logFile = PathUtils.join(dataDir, "tor.log");
    await IOUtils.makeDirectory(dataDir, { ignoreExisting: true });
    await IOUtils.remove(logFile, { ignoreAbsent: true });
    const base = exe.parent.parent.path;
    const geoip = PathUtils.join(base, "tor", "data", "geoip");
    const geoip6 = PathUtils.join(base, "tor", "data", "geoip6");
    const torrc = PathUtils.join(dataDir, "torrc");
    await IOUtils.writeUTF8(torrc, makeTorrc({
      dataDir,
      logFile,
      geoip: (await IOUtils.exists(geoip)) ? geoip : "",
      geoip6: (await IOUtils.exists(geoip6)) ? geoip6 : "",
      controlPortFile: this.controlPortFile(),
      cookieFile: this.cookieFile(),
      ownerPid: Services.appinfo.processID,
    }));
    await IOUtils.remove(this.controlPortFile(), { ignoreAbsent: true });
    if (!current()) {
      return stopped;
    }
    const proc = Cc["@mozilla.org/process/util;1"].createInstance(Ci.nsIProcess);
    proc.init(exe);
    // tor.exe is a console program. Without this Windows opens a black console window for it, and closing that ends tor.
    proc.startHidden = true;
    // The Linux tor bundle keeps its libevent and OpenSSL next to the program, and the program does not look there by
    // itself. The loader is pointed at that folder for this one launch and put back straight after, so nothing else
    // Painz starts later sees it. nsIProcess starts the program inside runwAsync, so the setting is in place in time.
    const linux = Services.appinfo.OS === "Linux";
    const oldLibPath = linux && Services.env.exists("LD_LIBRARY_PATH") ? Services.env.get("LD_LIBRARY_PATH") : "";
    if (linux) {
      Services.env.set("LD_LIBRARY_PATH", exe.parent.path + (oldLibPath ? ":" + oldLibPath : ""));
    }
    try {
      proc.runwAsync(["-f", torrc], 2, { observe: () => this.ended(proc) });
    } finally {
      if (linux) {
        Services.env.set("LD_LIBRARY_PATH", oldLibPath);
      }
    }
    this.proc = proc;

    // A system module has no setTimeout of its own.
    const { setTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      await new Promise(r => setTimeout(r, 750));
      if (!current()) {
        return stopped;
      }
      if (!proc.isRunning) {
        this.stop();
        return stopped;
      }
      let text = "";
      try {
        text = await IOUtils.readUTF8(logFile);
      } catch (e) {}
      if (!current()) {
        return stopped;
      }
      const st = readTorLog(text);
      if (st.socksPort) {
        this.socksPort = st.socksPort;
      }
      if (st.ready && this.socksPort) {
        this.installFilter();
        return { ok: true, socksPort: this.socksPort };
      }
    }
    this.stop();
    return { ok: false, error: "PZ-TOR-03", message: "tor did not finish starting in time." };
  },

  stop() {
    try {
      this.proc?.kill();
    } catch (e) {}
    this.proc = null;
    this.socksPort = null;
    this.starting = null;
  },

  // Says in the window what tor is doing. Starting can take a minute or two, and silence looks like a dead button.
  say(win, text, ms) {
    if (win && !win.closed) {
      ChromeUtils.importESModule("resource:///modules/painz/PainzStartup.sys.mjs").showNote(win, text, ms);
    }
  },
  sayResult(win, result) {
    if (result.ok) {
      this.say(win, "Tor is ready.");
    } else {
      this.say(win, `${START_ERRORS[result.error] || START_ERRORS["PZ-TOR-02"]} (${result.error})`, 12000);
    }
  },

  // The Tor container: created once, found again by name.
  ensureContainer() {
    const { ContextualIdentityService } = ChromeUtils.importESModule("resource://gre/modules/ContextualIdentityService.sys.mjs");
    let id = ContextualIdentityService.getPublicIdentities().find(i => i.name === TOR_CONTAINER_NAME);
    if (!id) {
      id = ContextualIdentityService.create(TOR_CONTAINER_NAME, "fence", "purple");
    }
    this.containerId = id.userContextId;
    return this.containerId;
  },

  // At the start of Painz: if the Tor container exists, its tabs are held from the first request on. Without this a Tor tab
  // that came back with the last session, or was opened from a container menu, went out directly until tor was started.
  // Whatever a crash left behind in the container is removed too.
  guard() {
    Services.obs.addObserver(this, "http-on-modify-request");
    const { ContextualIdentityService } = ChromeUtils.importESModule("resource://gre/modules/ContextualIdentityService.sys.mjs");
    const id = ContextualIdentityService.getPublicIdentities().find(i => i.name === TOR_CONTAINER_NAME);
    if (id) {
      this.containerId = id.userContextId;
      this.installFilter();
      this.forget();
    }
  },

  // Removes everything the Tor container stored: cookies, storage, cache, permissions. Ordinary and private data are kept
  // in two places, so both are asked for.
  async forget() {
    const id = this.containerId;
    if (id === null) {
      return;
    }
    for (const pattern of [{ userContextId: id }, { userContextId: id, privateBrowsingId: 1 }]) {
      await new Promise(resolve => Services.clearData.deleteDataFromOriginAttributesPattern(pattern, { onDataDeleted: resolve }));
    }
  },

  // The open Tor windows.
  windows() {
    return [...Services.wm.getEnumerator("navigator:browser")].filter(w => !w.closed && w.document.documentElement.hasAttribute("painz-tor"));
  },

  // tor ended without being asked to. Its tabs are held by the filter meanwhile. It is started again, at most three times in
  // ten minutes, and the Tor windows say what happened.
  async ended(proc) {
    if (this.proc !== proc || this.starting) {
      return; // stop() was called, or start() reports it
    }
    this.stop();
    const open = this.windows();
    if (!open.length) {
      return;
    }
    const now = Date.now();
    this.restarts = this.restarts.filter(t => now - t < 600000);
    let result = { ok: false, error: "PZ-TOR-04" };
    if (this.restarts.length < 3) {
      this.restarts.push(now);
      open.forEach(w => this.say(w, "Tor stopped. Starting it again. Nothing is sent meanwhile.", 0));
      result = await this.start();
    }
    this.windows().forEach(w => this.sayResult(w, result));
  },

  // Fail closed: a request from the Tor container is either sent through Tor or sent to a closed port.
  installFilter() {
    if (this.filter) {
      return;
    }
    const pps = Cc["@mozilla.org/network/protocol-proxy-service;1"].getService(Ci.nsIProtocolProxyService);
    const self = this;
    this.filter = {
      applyFilter(channel, defaultProxyInfo, callback) {
        let uc = null;
        try {
          uc = channel.loadInfo.originAttributes.userContextId;
        } catch (e) {}
        if (self.containerId === null || uc !== self.containerId) {
          // An ordinary tab that ended up in a Tor window looks like Tor but is not. Its traffic goes to a closed local
          // port, so it fails instead of going out directly. (Such tabs are also replaced on sight; this is the backstop.)
          if (self.inTorWindow(channel)) {
            callback.onProxyFilterResult(pps.newProxyInfo("socks", "127.0.0.1", 1, "", "painz-tor-closed", Ci.nsIProxyInfo.TRANSPARENT_PROXY_RESOLVES_HOST, 0xffffffff, null));
            return;
          }
          callback.onProxyFilterResult(defaultProxyInfo);
          return;
        }
        const port = self.socksPort || 1;
        const site = self.siteFor(channel);
        const { user, pass } = socksAuth(site, self.identity, self.siteRounds.get(site));
        const info = pps.newProxyInfoWithAuth(
          "socks", "127.0.0.1", port, user, pass, "", `painz-tor|${user}|${pass}`,
          Ci.nsIProxyInfo.TRANSPARENT_PROXY_RESOLVES_HOST, 0xffffffff, null
        );
        callback.onProxyFilterResult(info);
      },
    };
    pps.registerChannelFilter(this.filter, 0);
  },

  // Every request passes here before it is sent. From the Tor container, requests to this computer or its network stop here.
  // From an ordinary tab, a page with an onion address moves to a Tor window: it can not open anywhere else.
  observe(subject) {
    try {
      const channel = subject.QueryInterface(Ci.nsIHttpChannel);
      const uc = channel.loadInfo.originAttributes.userContextId;
      const host = channel.URI.host;
      if (uc && uc === this.containerId) {
        if (isLocalHost(host)) {
          channel.cancel(Cr.NS_ERROR_CONNECTION_REFUSED);
        }
      } else if (host.endsWith(".onion")) {
        this.moveOnion(channel);
      }
    } catch (e) {}
  },

  moveOnion(channel) {
    const li = channel.loadInfo;
    const browser = li.browsingContext?.top?.embedderElement;
    const win = browser?.documentGlobal;
    if (li.externalContentPolicyType !== Ci.nsIContentPolicy.TYPE_DOCUMENT || channel.requestMethod !== "GET" || !win?.gBrowser) {
      return;
    }
    // Painz moves the address by itself only when the person typed it, searched or used a bookmark. A site that sends its
    // visitors to an onion address made for each of them could tell who they are, so then Painz asks first.
    const own = li.triggeringPrincipal?.isSystemPrincipal && !li.redirectChain.some(r => !r.principal?.isSystemPrincipal);
    const on = Services.prefs.getBoolPref("painz.tor.enabled", false);
    const url = channel.URI.spec;
    channel.cancel(Cr.NS_BINDING_ABORTED); // it can not load here, and nothing was sent yet
    const { setTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");
    setTimeout(() => {
      const tab = win.closed ? null : win.gBrowser.getTabForBrowser(browser);
      if (!tab) {
        return;
      }
      if (!own || !on) {
        this.askOnion(win, browser, url, on).catch(e => console.error("Painz onion question:", e));
        return;
      }
      if (tab.selected) {
        win.gURLBar.handleRevert();
      }
      // A tab that was opened only for this address has nothing left to show.
      if (win.gBrowser.tabs.length > 1 && browser.currentURI?.spec === "about:blank") {
        win.gBrowser.removeTab(tab);
      }
      this.openTab(win, url);
    }, 0);
  },

  // A bar above the page with one button, so nothing opens before the person says so.
  async askOnion(win, browser, url, on) {
    const box = win.gBrowser.getNotificationBox(browser);
    const old = box.getNotificationWithValue("painz-onion");
    if (old) {
      box.removeNotification(old);
    }
    const bar = await box.appendNotification("painz-onion", {
      label: on ? "This page wants to open an onion address. It opens only through Tor." : "This is an onion address. It opens only through Tor, and Tor is switched off.",
      priority: box.PRIORITY_INFO_HIGH,
    }, [{
      label: on ? "Open in Tor window" : "Switch Tor on and open",
      accessKey: "O",
      callback: () => {
        Services.prefs.setBoolPref("painz.tor.enabled", true);
        this.openTab(win, url);
      },
    }]);
    if (bar) {
      bar.persistence = 1;
    }
  },

  // Opens an address through Tor: in the Tor window that is open, or in a new one.
  async openTab(parentWindow, url) {
    const win = this.running ? this.windows().pop() : null;
    if (!win) {
      return this.openWindow(parentWindow, url);
    }
    win.gBrowser.selectedTab = win.gBrowser.addTab(url, {
      userContextId: this.ensureContainer(),
      triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal(),
    });
    win.focus();
    return { ok: true, socksPort: this.socksPort };
  },

  // New identity (milestone 3.9): forget everything the Tor container stored, close its tabs, restart tor so it builds
  // fresh circuits, and open one new Tor tab. It restarts the program because that needs no control connection.
  newIdentity(parentWindow) {
    if (!this.renewing) {
      this.renewing = this.renewIdentity(parentWindow).finally(() => { this.renewing = null; });
    }
    return this.renewing;
  },

  async renewIdentity(parentWindow) {
    if (this.starting && this.opening.size) {
      return this.openWindow(parentWindow); // the first Tor window is still on its way, so its identity is new already
    }
    const id = this.ensureContainer();
    const { BrowserWindowTracker } = ChromeUtils.importESModule("resource:///modules/BrowserWindowTracker.sys.mjs");
    // A window that holds only Tor tabs would close with its last tab (and with it, perhaps the whole browser). Such a
    // window first gets one fresh, empty Tor tab, which is kept and becomes the new identity's first tab.
    let kept = null;
    for (const w of BrowserWindowTracker.orderedWindows) {
      const tor = w.gBrowser.tabs.filter(t => t.userContextId === id);
      if (!tor.length) {
        continue;
      }
      let fresh = null;
      if (tor.length === w.gBrowser.tabs.length) {
        fresh = w.gBrowser.addTab("about:blank", { userContextId: id, triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
        w.gBrowser.selectedTab = fresh;
        kept = kept || fresh;
      }
      for (const tab of tor) {
        w.gBrowser.removeTab(tab);
      }
    }
    await this.forget();
    this.identity = String(Math.floor(Math.random() * 1e12));
    this.siteRounds.clear();
    this.stop();
    if (kept) {
      const win = kept.documentGlobal;
      this.say(win, STARTING_TEXT, 0);
      const started = await this.start();
      this.sayResult(win, started);
      return started.ok ? { ok: true, socksPort: started.socksPort } : started;
    }
    const opener = parentWindow && !parentWindow.closed ? parentWindow : BrowserWindowTracker.getTopWindow();
    return this.openWindow(opener);
  },

  // Opens a Tor window: starts tor if needed, then a new window whose first tab is in the Tor container.
  // Pressing the button again while that window is on its way gives the same window, not another one.
  openWindow(parentWindow, url = "about:blank") {
    let job = this.opening.get(url);
    if (!job) {
      job = this.makeWindow(parentWindow, url).finally(() => this.opening.delete(url));
      this.opening.set(url, job);
    }
    return job;
  },

  async makeWindow(parentWindow, url) {
    const id = this.ensureContainer();
    this.installFilter(); // installed before tor is ready on purpose, so nothing can connect directly meanwhile
    const wait = !this.running;
    if (wait) {
      this.say(parentWindow, STARTING_TEXT, 0);
    }
    const started = await this.start();
    if (wait) {
      this.sayResult(parentWindow, started);
    }
    if (!started.ok) {
      return started;
    }
    const { BrowserWindowTracker } = ChromeUtils.importESModule("resource:///modules/BrowserWindowTracker.sys.mjs");
    // A private window: its tabs are never written to the history, the list of closed windows, the session file or the disk
    // cache, and cookies stay in memory. The container on top of it is what sends it through tor.
    const win = BrowserWindowTracker.openWindow({ openerWindow: parentWindow, args: null, private: true });
    await new Promise(r => win.addEventListener("load", r, { once: true }));
    // Its own accent colour (PainzTheme torAccent), so a Tor window is never mistaken for an ordinary one.
    win.document.documentElement.setAttribute("painz-tor", "true");
    await win.delayedStartupPromise;
    const tab = win.gBrowser.addTab(url, {
      userContextId: id,
      triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal(),
    });
    win.gBrowser.selectedTab = tab;
    // The window opened with an ordinary first tab. It goes, so the Tor window holds only Tor tabs.
    for (const t of [...win.gBrowser.tabs]) {
      if (t !== tab && t.userContextId !== id) {
        win.gBrowser.removeTab(t);
      }
    }
    this.guardWindow(win, id);
    win.addEventListener("unload", () => {
      const left = BrowserWindowTracker.orderedWindows.some(w => w !== win && w.gBrowser.tabs.some(t => t.userContextId === id));
      if (!left && !this.opening.size) {
        this.stop();
        this.forget();
      }
    });
    return { ok: true, socksPort: started.socksPort };
  },
};
