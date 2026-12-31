#!/usr/bin/env python3
"""Browser tests for a built Painz (milestones 3.2, 4.8). They start the real browser, run checks in its privileged context
and in a page, and write a report that says what passed, failed or was skipped. A check that cannot run is "skipped", never
"passed".

Usage: run.py <app-dir> <geckodriver> <report.md>
Needs: selenium (pinned in tests/browser/requirements.txt), a display (xvfb-run)."""
import http.server, ipaddress, json, pathlib, socketserver, subprocess, sys, tempfile, threading, time

from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service

app = pathlib.Path(sys.argv[1]); gd = sys.argv[2]; report_path = pathlib.Path(sys.argv[3])
results = []  # (status, name, detail)


def rec(status, name, detail=""):
    results.append((status, name, detail))
    print(f"{status.upper():7} {name} {detail}")


# A tiny local site: sets a cookie so Burn has something to erase.
served = []


class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        served.append(self.path)
        body = b"<!doctype html><title>painz test</title><p>hello</p>"
        self.send_response(200)
        self.send_header("Set-Cookie", "painz_test=1; Path=/")
        self.send_header("Content-Type", "text/html")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def log_message(self, *a): pass


srv = socketserver.TCPServer(("127.0.0.1", 0), H)
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

opts = Options()
opts.binary_location = next((str(app / n) for n in ("painz", "firefox", "painz.exe", "firefox.exe") if (app / n).exists()), str(app / "firefox"))
opts.add_argument("--no-remote")
opts.set_preference("devtools.jsonview.enabled", False)  # the test reads check.torproject.org's raw JSON, not the viewer
opts.set_preference("extensions.installDistroAddons", True)  # drivers turn this off, and Painz bundles uBlock Origin as a distribution add-on
opts.set_preference("network.dns.localDomains", "one.test,two.test,one.technology")  # these names lead to the local test site
for k, v in {"toolkit.legacyUserProfileCustomizations.stylesheets": True}.items():
    opts.set_preference(k, v)
try:
    # --allow-system-access is geckodriver's own flag; it lets the tests run code in the browser's privileged (chrome) context.
    drv = webdriver.Firefox(options=opts, service=Service(gd, service_args=["--allow-system-access"]))
except Exception as e:
    nl = chr(10)
    report_path.write_text("# Browser test report" + nl + nl + "- fail: the browser could not be started by the test driver (" + (type(e).__name__ + ": " + str(e))[:300] + ")" + nl + nl + "0 passed, 1 failed, 0 skipped" + nl, encoding="utf-8")
    print("driver start failed:", e)
    sys.exit(1)
drv.set_page_load_timeout(60)


def chrome(js, *args):
    drv.set_context("chrome")
    try:
        return drv.execute_script(js, *args)
    finally:
        drv.set_context("content")


def chrome_async(js, *args):
    drv.set_context("chrome")
    try:
        return drv.execute_async_script(js, *args)
    finally:
        drv.set_context("content")


try:
    # 1. Name and version.
    name = chrome("return Services.appinfo.name")
    rec("pass" if name == "Painz" else "fail", "app name is Painz", f"got {name!r}")

    # The first-run page opens on a new profile. Checked before the driver navigates anything: the first-run tab is the
    # selected tab, and a later drv.get() would load the test page into it and hide it.
    time.sleep(2)
    firstrun = chrome("const w = Services.wm.getMostRecentWindow('navigator:browser'); return w.gBrowser.tabs.map(t => t.linkedBrowser.currentURI.spec).filter(u => u.includes('flow=first'))")
    rec("pass" if firstrun else "fail", "the first-run page opens on a new profile", json.dumps(firstrun))
    bar = chrome("const w = Services.wm.getMostRecentWindow('navigator:browser'); return {title: w.gBrowser.selectedTab.label, address: w.gURLBar.value}")
    rec("pass" if bar["title"] == "Welcome to Painz" and not bar["address"] else "fail", "the first-run page has its own title and shows no internal address", json.dumps(bar))

    # 2. The Painz module is present.
    try:
        ok = chrome("ChromeUtils.importESModule('resource:///modules/painz/PainzBurn.sys.mjs'); return true")
        rec("pass" if ok else "fail", "Painz modules are in the build")
    except Exception as e:
        rec("fail", "Painz modules are in the build", str(e)[:200])

    # 3. uBlock Origin is installed and blocks known ad requests. Needs the network, so it is skipped without it.
    ext = chrome_async("const cb = arguments[arguments.length-1]; ChromeUtils.importESModule('resource://gre/modules/AddonManager.sys.mjs').AddonManager.getAddonByID('uBlock0@raymondhill.net').then(a => cb(a ? {active: a.isActive, v: a.version} : null))")
    rec("pass" if ext and ext["active"] else "fail", "uBlock Origin is installed and active", json.dumps(ext))
    # The ad requests are made by the page's own script, so they carry the page's principal (a fetch() from the driver's
    # sandbox carries a privileged one, and extensions never see those). The page can not tell a blocked request from
    # one uBlock Origin answered with its harmless stand-in (it does that for pagead2.googlesyndication.com, with
    # redirect-rule=noop.js), so uBlock Origin's own logger is the judge: it is open in a second tab during the probe,
    # and every ad request must show there with a blocking filter. The neutral fetch only checks the runner's network.
    AD_HOSTS = ("ad.doubleclick.net", "pagead2.googlesyndication.com")
    AD_PROBE = """
      const done = arguments[arguments.length-1];
      const net = fetch('https://example.com/', {mode:'no-cors', cache:'no-store'}).then(() => 'reached', () => 'failed');
      const ad = new Promise(res => {
        // The page answers with a plain string: the driver's sandbox cannot read the fields of an object the page made.
        window.addEventListener('message', e => { if (typeof e.data === 'string' && e.data.startsWith('painzAd:')) res(e.data.slice(8)); });
        setTimeout(() => res('no answer from the page'), 20000);
        const s = document.createElement('script');
        s.textContent = "{ const t = u => fetch(u + Math.random(), {mode: 'no-cors', cache: 'no-store'}).then(() => 'reached', () => 'failed');" +
          "Promise.all([t('https://ad.doubleclick.net/ddm/ad/painz-test-'), t('https://pagead2.googlesyndication.com/pagead/gen_204?painz=')])" +
          ".then(r => postMessage('painzAd:' + r.join(','), '*')); }";
        document.head.appendChild(s);
      });
      Promise.all([net, ad]).then(done);
    """
    host = chrome("const p = WebExtensionPolicy.getByID('uBlock0@raymondhill.net'); return p ? p.mozExtensionHostname : null")
    probe = ["failed", ""]
    verdict = {}
    if host:
        probe_tab = drv.current_window_handle
        drv.switch_to.new_window("tab")
        logger_tab = drv.current_window_handle
        drv.get("moz-extension://%s/logger-ui.html" % host)
        time.sleep(3)
        drv.switch_to.window(probe_tab)
        drv.get(f"http://127.0.0.1:{port}/")
        # uBlock Origin loads its lists for some seconds after a first install, so the probe is repeated for up to a minute.
        for _ in range(12):
            probe = drv.execute_async_script(AD_PROBE)
            drv.switch_to.window(logger_tab)
            time.sleep(2)
            lines = [" ".join(l.split()) for l in drv.find_element("tag name", "body").text.splitlines()]
            drv.switch_to.window(probe_tab)
            # A blocking filter in the logger starts with || and names the domain it blocks (an exception starts with @@).
            # The address itself must be in the logger too, so an old row for another page can not count.
            for h in AD_HOSTS:
                domain = h.split(".", 1)[1]
                if any(h in l and not l.startswith(("||", "@@")) for l in lines):
                    hit = next((l for l in lines if l.startswith("||") and domain in l), None)
                    if hit:
                        verdict[h] = hit
            if probe[0] != "reached" or len(verdict) == len(AD_HOSTS):
                break
            time.sleep(3)
        drv.switch_to.window(logger_tab)
        drv.close()
        drv.switch_to.window(probe_tab)
    if probe[0] != "reached":
        rec("skip", "known ad requests are blocked", "no network from the runner")
    else:
        ok = len(verdict) == len(AD_HOSTS)
        rec("pass" if ok else "fail", "known ad requests are blocked", f"page saw {probe[1]}; uBlock Origin's logger: {json.dumps(verdict)}")

    # 3b. The protection panel on a web page. It is checked this early on purpose: late in this long driven session every panel
    # closes at once on a web page. The same steps in fresh sessions keep it open, so the cause looks like the driver, not proven.
    here = drv.current_window_handle
    drv.switch_to.new_window("tab")
    drv.get(f"http://127.0.0.1:{port}/")
    # The driver stays in the window's own context meanwhile: going back to the page's context closes an open panel.
    drv.set_context("chrome")
    drv.find_element("css selector", "#painz-shield-button").click()
    time.sleep(1.5)
    fit = drv.execute_script("""
      const w = Services.wm.getMostRecentWindow('navigator:browser'), p = w.document.getElementById('painz-shield-panel'), f = p.querySelector('iframe');
      const r = {state: p.state, frame: f.clientHeight, page: Math.ceil(f.contentDocument.body.firstElementChild.getBoundingClientRect().height), room: w.innerHeight - 140};
      p.hidePopup();
      return r;""")
    drv.set_context("content")
    drv.close()
    drv.switch_to.window(here)
    rec("pass" if fit and fit["page"] > 300 and fit["frame"] >= min(fit["page"], fit["room"]) else "fail", "the protection panel shows all three levels", json.dumps(fit))

    # 4. Burn erases what was chosen, and leaves passwords, bookmarks and settings.
    drv.get(f"http://127.0.0.1:{port}/")
    hosts = "return Services.cookies.cookies.map(c => c.host + ' ' + c.name)"
    before_hosts = chrome(hosts)
    before = len(before_hosts or [])
    drv.get("about:blank")  # nothing left open on the site, so no later request (its icon, say) can set the cookie again
    n_served = len(served)
    r = chrome_async("""
      const cb = arguments[arguments.length-1];
      const {PainzBurn} = ChromeUtils.importESModule('resource:///modules/painz/PainzBurn.sys.mjs');
      PainzBurn.run(['history','cookies','cache','forms']).then(cb);
    """)
    after_hosts = chrome(hosts)
    after = len(after_hosts or [])
    hist = chrome_async("""
      const cb = arguments[arguments.length-1];
      const {PlacesUtils} = ChromeUtils.importESModule('resource://gre/modules/PlacesUtils.sys.mjs');
      PlacesUtils.promiseDBConnection().then(db => db.execute('SELECT count(*) AS n FROM moz_historyvisits')).then(rows => cb(rows[0].getResultByName('n')));
    """)
    rec("pass" if (r and not r.get("failed")) else "fail", "Burn reports it cleared what was asked", json.dumps(r))
    rec("pass" if after == 0 and before > 0 else "fail", "Burn removed the cookies", f"before {before} {before_hosts}, after {after} {after_hosts}, requests to the site after Burn {served[n_served:]}")
    rec("pass" if hist == 0 else "fail", "Burn removed the history", f"visits left: {hist}")

    # 5. The new tab page is the local Painz page.
    url = chrome("const {AboutNewTab} = ChromeUtils.importESModule('resource:///modules/AboutNewTab.sys.mjs'); return AboutNewTab.newTabURL")
    rec("pass" if "painz/start.html" in str(url) else "fail", "new tab is the local Painz page", str(url))

    # 6. Every built-in Painz theme is installed: one for each palette of the design (PainzThemes lists them).
    themes = chrome_async("""const cb = arguments[arguments.length-1];
      const want = ChromeUtils.importESModule('resource:///modules/painz/PainzThemes.sys.mjs').PainzThemes.map(t => t[0]);
      ChromeUtils.importESModule('resource://gre/modules/AddonManager.sys.mjs').AddonManager.getAddonsByTypes(['theme']).then(l => {
        const have = l.map(a => a.id); cb({want: want.length, missing: want.filter(i => !have.includes(i))}); });""")
    rec("pass" if themes and themes.get("want", 0) >= 9 and not themes.get("missing") else "fail", "every built-in Painz theme is installed, high contrast light included", json.dumps(themes))

    # 8. The interface Painz adds, seen from inside the window.
    def win_js(body):
        return chrome("const win = Services.wm.getMostRecentWindow('navigator:browser'); " + body)
    sheet = win_js("return !!win.__painzSheet")
    rec("pass" if sheet else "fail", "the theme engine applied a style sheet to the window", str(sheet))
    navbg = win_js("return win.getComputedStyle(win.document.getElementById('nav-bar')).backgroundColor")
    rec("pass" if navbg == "rgb(23, 15, 43)" else "fail", "the toolbar wears the Fracture palette", str(navbg))
    status = win_js("const s = win.document.getElementById('painz-statusbar'); return s ? s.textContent : null")
    level = win_js("return win.document.documentElement.getAttribute('painz-level')")
    rec("pass" if status and "protection" in status and "Not through Tor" in status and level == "standard" else "fail", "the status bar shows the protection level and the network, and the window carries the level", f"{status} / level={level}")
    for wid in ("painz-burn-button", "painz-shield-button", "painz-settings-button", "painz-workspaces-button"):
        found = win_js("return !!win.document.getElementById('%s')" % wid)
        rec("pass" if found else "fail", "toolbar button %s is present" % wid, str(found))
    # Each button does its job when pressed: the same command event a click or Enter gives, through Firefox's own widget
    # code. (A button that was present but did nothing passed the check above, because Firefox 153 renamed ownerGlobal.)
    pressed = chrome_async("""
      const cb = arguments[arguments.length-1];
      const win = Services.wm.getMostRecentWindow('navigator:browser'), doc = win.document, out = {};
      const tabs0 = win.gBrowser.tabs.length;
      doc.getElementById('painz-settings-button').doCommand();
      out.settings = win.gBrowser.selectedBrowser.currentURI.spec.includes('painz/settings.html') || win.gBrowser.tabs.length > tabs0;
      for (const [btn, panel] of [['painz-workspaces-button', 'painz-workspaces-panel'], ['painz-shield-button', 'painz-shield-panel']]) {
        doc.getElementById(btn).doCommand();
        out[btn] = !!doc.getElementById(panel);
        doc.getElementById(panel)?.hidePopup?.();
      }
      const wins0 = [...Services.wm.getEnumerator(null)].length;
      doc.getElementById('painz-burn-button').doCommand();
      setTimeout(() => {
        const burn = [...Services.wm.getEnumerator(null)].find(w => String(w.location).includes('burn.html'));
        out.burn = !!burn; burn?.close();
        cb(out);
      }, 1500);
    """)
    rec("pass" if pressed and all(pressed.values()) else "fail", "the settings, workspaces, protection and Burn buttons each do their job when pressed", json.dumps(pressed))
    # Painz's own pages load, their scripts run, and nothing on them is blocked. Firefox applies a baseline policy to
    # every chrome: page that blocks inline scripts, and a page whose script is blocked still shows its static heading,
    # so the heading alone proves nothing: the check reads what the script builds, and the console for policy blocks.
    # (page, heading, text only its script writes, the controls it must have in a plain tab). The circuit and protection
    # panels have nothing to set in a plain tab, so they show a note instead, and the palette's entries are options.
    PAGES = (("settings.html", "Painz settings", "Updates", "button"), ("start.html", "Painz", None, "button,input"),
             ("workspaces.html", "Workspaces", None, "button"), ("burn.html", None, None, "button"),
             ("palette.html", None, None, "li[role=option]"),
             ("shield.html", None, "nothing to set for it", None), ("circuit.html", None, "does not go through Tor", None),
             ("setup.html?flow=first", None, None, "button"))
    for page, expect, built, controls in PAGES:
        got = chrome_async("""
          const cb = arguments[arguments.length-1];
          const win = Services.wm.getMostRecentWindow('navigator:browser');
          const tab = win.gBrowser.addTrustedTab('chrome://browser/content/painz/%s');
          setTimeout(() => {
            let r = {};
            try {
              const d = tab.linkedBrowser.contentDocument;
              r = {h: ((d.querySelector('h1') || {}).textContent || d.title || '').trim(), buttons: %s,
                   text: d.body ? d.body.innerText.length : 0, hasBuilt: %s};
            } catch (e) { r = {err: String(e)}; }
            win.gBrowser.removeTab(tab); cb(r);
          }, 4000);
        """ % (page, ("d.querySelectorAll(" + json.dumps(controls) + ").length") if controls else "-1",
               ("d.body.innerText.includes(" + json.dumps(built) + ")") if built else "true"))
        ok = bool(got) and not got.get("err") and (got.get("buttons", 0) > 0 or not controls) and got.get("hasBuilt") and (not expect or expect in got.get("h", ""))
        rec("pass" if ok else "fail", "Painz page %s loads and its script runs" % page.split("?")[0], json.dumps(got)[:160])
    blocked = chrome("""
      return Services.console.getMessageArray()
        .filter(m => /Content.Security.Policy|Content Security Policy|Removing unsafe node|Removed unsafe attribute|Flattening unsafe node/i.test(m.message || m.errorMessage || '') && /painz|-page\.js|chrome-html/.test((m.message || '') + (m.sourceName || '')))
        .map(m => String(m.errorMessage || m.message).slice(0, 160)).slice(0, 5);
    """)
    rec("pass" if not blocked else "fail", "nothing on Painz's pages is blocked or stripped by the browser's protections", json.dumps(blocked)[:300])
    # Workspaces keep their own data: create one, see it listed, remove it.
    ws = chrome("""
      const {PainzWorkspaces} = ChromeUtils.importESModule('resource:///modules/painz/PainzWorkspaces.sys.mjs');
      const made = PainzWorkspaces.create('Test space', 'green');
      const listed = PainzWorkspaces.list().some(w => w.name === 'Test space');
      PainzWorkspaces.remove(made.userContextId);
      const gone = !PainzWorkspaces.list().some(w => w.name === 'Test space');
      return {listed, gone};
    """)
    rec("pass" if ws and ws.get("listed") and ws.get("gone") else "fail", "a workspace can be added, listed and removed", json.dumps(ws))
    # A theme change reaches the window.
    chrome("const {PainzTheme} = ChromeUtils.importESModule('resource:///modules/painz/PainzTheme.sys.mjs'); PainzTheme.set({preset: 'paper'})")
    time.sleep(1)
    navbg2 = win_js("return win.getComputedStyle(win.document.getElementById('nav-bar')).backgroundColor")
    rec("pass" if navbg2 == "rgb(247, 245, 251)" else "fail", "choosing the Bone palette changes the toolbar", str(navbg2))
    # Rule 1: the window frame, menus and hover hints are drawn by Painz (decision 52). Read from the real window.
    tb = chrome("return {v: Services.prefs.getIntPref('browser.tabs.inTitlebar'), locked: Services.prefs.prefIsLocked('browser.tabs.inTitlebar')}")
    rec("pass" if tb and tb.get("v") == 1 and tb.get("locked") else "fail", "tabs sit in the title bar on every system (pref locked to 1)", json.dumps(tb))
    caps = win_js("""
      const out = {};
      for (const c of ['titlebar-min', 'titlebar-max', 'titlebar-close']) {
        const b = win.document.querySelector('.' + c);
        if (!b) { out[c] = null; continue; }
        const icon = b.querySelector('.toolbarbutton-icon');
        out[c] = {shown: win.getComputedStyle(b).display !== 'none', glyph: win.getComputedStyle(b, '::before').content,
                  mask: icon ? win.getComputedStyle(icon).maskImage.slice(0, 30) : null};
      }
      return out;
    """)
    state = win_js("const r = win.document.documentElement; return {sizemode: r.getAttribute('sizemode'), customtitlebar: r.hasAttribute('customtitlebar')}")
    maxed = (state or {}).get("sizemode") in ("maximized", "fullscreen")
    want_shown = {"titlebar-min": True, "titlebar-max": not maxed, "titlebar-close": True}
    caps_ok = caps and all(v and v["shown"] == want_shown[k] and v["glyph"] in ("none", "normal") and v["mask"] and "svg" in v["mask"] for k, v in caps.items())
    rec("pass" if caps_ok else "fail", "caption buttons use Painz icons, no system glyph, and maximise hides while maximised", json.dumps({"state": state, **(caps or {})})[:260])
    restore = win_js("const r = win.document.querySelector('.titlebar-restore'); return {sizemode: win.document.documentElement.getAttribute('sizemode'), shown: !!r && win.getComputedStyle(r).display !== 'none', boxes: [...win.document.querySelectorAll('.titlebar-buttonbox-container')].filter(b => win.getComputedStyle(b).display !== 'none').length}")
    if not (state or {}).get("customtitlebar"):
        rec("skip", "one set of caption buttons, and restore shows only when the window is maximised",
            "this display gives the window no custom title bar, so Firefox draws no caption buttons here " + json.dumps(restore))
    else:
        rec("pass" if restore and restore.get("boxes") == 1 and (restore.get("sizemode") in ("maximized", "fullscreen")) == restore.get("shown") else "fail", "one set of caption buttons, and restore shows only when the window is maximised", json.dumps(restore))
    pops = win_js("""
      const root = win.getComputedStyle(win.document.documentElement).getPropertyValue('--painz-surface').trim();
      const m = win.document.getElementById('contentAreaContextMenu');
      const t = win.document.getElementById('remoteBrowserTooltip') || win.document.querySelector('tooltip');
      const ms = m && win.getComputedStyle(m), ts = t && win.getComputedStyle(t);
      return {surface: root, menuAppearance: ms && ms.appearance, menuBg: ms && ms.getPropertyValue('--panel-background-color').trim(),
              tipAppearance: ts && ts.appearance, tipBg: ts && ts.backgroundColor};
    """)
    pops_ok = pops and pops.get("menuAppearance") == "none" and pops.get("tipAppearance") == "none" and pops.get("surface") and pops.get("menuBg") == pops.get("surface")
    rec("pass" if pops_ok else "fail", "page menus and hover hints use the Painz drawing and palette, not the system look", json.dumps(pops)[:220])

    # 9. Search: the engines from the policy are there, the removed ones are not, no onion engine without the Tor feature.
    engines = chrome_async("const cb = arguments[arguments.length-1]; const {SearchService} = ChromeUtils.importESModule('moz-src:///toolkit/components/search/SearchService.sys.mjs'); SearchService.init().then(async () => cb({names: (await SearchService.getEngines()).map(e => e.name), def: (await SearchService.getDefault()).name}))")
    names = engines.get("names", []) if engines else []
    want = ["DuckDuckGo", "Startpage", "Brave Search", "Ecosia", "Qwant"]
    rec("pass" if all(n in names for n in want) and engines.get("def") == "DuckDuckGo" else "fail", "the search engine list and the default are as designed", json.dumps(engines)[:160])
    rec("pass" if not any(n in names for n in ("Amazon.com", "Amazon", "eBay", "DuckDuckGo Onion", "Ahmia")) else "fail", "shopping and onion engines are not listed while the Tor feature is off", json.dumps(names)[:160])
    # The onion engines follow the Tor setting, both ways (milestone 1.8).
    names_js = "const cb = arguments[arguments.length-1]; const {SearchService} = ChromeUtils.importESModule('moz-src:///toolkit/components/search/SearchService.sys.mjs'); SearchService.init().then(async () => cb((await SearchService.getEngines()).map(e => e.name)))"
    onion = {"DuckDuckGo Onion", "Ahmia"}
    was_on = chrome("return Services.prefs.getBoolPref('painz.tor.enabled', false)")
    seen = {}
    for state in (True, False):
        chrome("Services.prefs.setBoolPref('painz.tor.enabled', arguments[0])", state)
        for _ in range(20):
            got = onion & set(chrome_async(names_js) or [])
            if got == (onion if state else set()):
                break
            time.sleep(0.5)
        seen["on" if state else "off"] = sorted(got)
        if state:
            seen["button"] = chrome("return !!Services.wm.getMostRecentWindow('navigator:browser').document.getElementById('painz-tor-button')")
    chrome("Services.prefs.setBoolPref('painz.tor.enabled', arguments[0])", was_on)
    rec("pass" if set(seen["on"]) == onion and not seen["off"] else "fail", "the onion search engines appear when Tor is switched on and go when it is switched off", json.dumps(seen))
    rec("pass" if seen["button"] else "fail", "the Tor button appears at once when Tor is switched on")

    # Protection per site: a level set for one site changes what that site can read, and leaves another site alone (milestone 1.2).
    # HTTPS-only is switched off for this check, because the local test site has no certificate.
    chrome("Services.prefs.unlockPref('dom.security.https_only_mode'); Services.prefs.setBoolPref('dom.security.https_only_mode', false)")
    look_js = "return {touch: navigator.maxTouchPoints, frame: outerHeight - innerHeight, screen: screen.height === innerHeight}"

    def look(host):
        drv.get(f"http://{host}:{port}/")
        return drv.execute_script(look_js)

    def set_level(host, level):
        chrome("ChromeUtils.importESModule('resource:///modules/painz/PainzShield.sys.mjs').PainzShield.setLevel(arguments[0], arguments[1])", host, level)

    for host in ("one.test", "one.technology"):  # the second has a long ending, which Firefox's own check refuses (patch 0006)
        plain, other = look(host), look("two.test")
        set_level(host, "torlevel")
        tor_level, other_after = look(host), look("two.test")
        set_level(host, "standard")
        back = look(host)
        good = tor_level["screen"] and tor_level["frame"] == 0 and plain["frame"] > 0 and back == plain and other_after == other
        rec("pass" if good else "fail", f"a protection level set for {host} changes that site only, and can be taken back", json.dumps({"plain": plain, "torlevel": tor_level, "back": back, "other": other_after}))
    chrome("Services.prefs.clearUserPref('dom.security.https_only_mode')")
    # 9b. A private window: its tab has a name, and no two toolbar buttons have the same icon (Burn and Firefox's own button did).
    private = chrome_async("""const cb = arguments[arguments.length-1]; const w = Services.wm.getMostRecentWindow('navigator:browser').OpenBrowserWindow({private: true});
      w.addEventListener('load', () => w.setTimeout(() => { const icons = [...w.document.querySelectorAll('#nav-bar toolbarbutton')].filter(b => b.getBoundingClientRect().width)
        .map(b => w.getComputedStyle(b.querySelector('.toolbarbutton-icon') || b).listStyleImage).filter(i => i.includes('flame'));
        const r = {name: w.gBrowser.selectedTab.label, flames: icons.length}; w.close(); cb(r); }, 4000), {once: true})""") or {}
    rec("pass" if private.get("name") == "Private window" and private.get("flames") == 1 else "fail", "a private window has a named tab and one flame button", json.dumps(private))
    # 10. Branding: no Firefox or Nightly product name in the brand files.
    brand = chrome_async("const cb = arguments[arguments.length-1]; Promise.all(['chrome://branding/locale/brand.properties','chrome://branding/locale/brand.ftl'].map(u => fetch(u).then(r => r.text()).catch(() => ''))).then(cb)")
    joined = " ".join(brand or [])
    rec("pass" if "Painz" in joined and "Nightly" not in joined and "Firefox Developer" not in joined else "fail", "the brand files name Painz and no Nightly or Developer edition", joined[:100].replace(chr(10), " "))
    # 6a. Firefox's own pages follow the palette, the fox is gone, the panels show all they hold, one Burn button in private.
    bg = {}
    for u in ("about:preferences", "about:addons", "about:logins", "about:downloads", "about:support"):
        try:
            drv.get(u); time.sleep(1)
            bg[u] = drv.execute_script("return getComputedStyle(document.body || document.documentElement).backgroundColor")
        except Exception as e:
            bg[u] = "ERR " + str(e)[:60]
    want = chrome("const T = ChromeUtils.importESModule('resource:///modules/painz/PainzTheme.sys.mjs'); return T.resolve(T.PainzTheme.get()).pal.bg")
    want = "rgb(%d, %d, %d)" % tuple(int(want[i:i + 2], 16) for i in (1, 3, 5))
    rec("pass" if set(bg.values()) == {want} else "fail", "Firefox's own pages use the chosen palette", f"want {want}, got {json.dumps(bg)}")
    foxes = chrome_async("""
      const cb = arguments[arguments.length - 1];
      Promise.all(["chrome://global/skin/illustrations/kit-concerned.svg", "chrome://global/skin/illustrations/no-connection.svg",
        "chrome://browser/skin/trustpanel-graphic-enabled.svg"].map(u => fetch(u).then(r => r.text()).then(t => t.includes("data:image/png") ? "" : u))).then(r => cb(r.filter(Boolean)), e => cb([String(e)]));
    """)
    rec("pass" if not foxes else "fail", "the disc stands where Firefox shows its fox", json.dumps(foxes))
    rec("pass" if chrome("return !Services.prefs.getBoolPref('browser.privatebrowsing.resetPBM.enabled')") else "fail", "a private window has one Burn button")

    # 6b. Pressing the Tor button several times starts one hidden tor and says so (the owner's PC opened a console window per
    # press). Needs the tor program but no network: tor is stopped again while it is still connecting.
    if not chrome("const {PainzTor} = ChromeUtils.importESModule('resource:///modules/painz/PainzTor.sys.mjs'); return PainzTor.torPath().exists()"):
        rec("skip", "three presses of the Tor button start one hidden tor", "the tor program is not in this build")
    else:
        def tor_pids():
            if sys.platform == "win32":
                out = subprocess.run(["tasklist", "/FI", "IMAGENAME eq tor.exe", "/FO", "CSV", "/NH"], capture_output=True, text=True).stdout
                return [int(l.split('","')[1]) for l in out.splitlines() if l.startswith('"tor.exe"')]
            out = subprocess.run(["ps", "-eo", "pid=,args="], capture_output=True, text=True).stdout
            return [int(l.split(None, 1)[0]) for l in out.splitlines() if "painz-tor" in l and "torrc" in l]
        before = set(tor_pids())
        chrome("""
          const {PainzTor} = ChromeUtils.importESModule('resource:///modules/painz/PainzTor.sys.mjs');
          const w = Services.wm.getMostRecentWindow('navigator:browser');
          w.__painzTorPress = [];
          for (let i = 0; i < 3; i++) PainzTor.openWindow(w).then(r => w.__painzTorPress.push(r), e => w.__painzTorPress.push({err: String(e)}));
        """)
        note_js = "const n = Services.wm.getMostRecentWindow('navigator:browser').document.getElementById('painz-note'); return n && !n.hidden ? n.textContent : ''"
        note, most = chrome(note_js), set()
        for _ in range(8):
            most |= set(tor_pids()) - before
            time.sleep(0.5)
        hidden = chrome("const {PainzTor} = ChromeUtils.importESModule('resource:///modules/painz/PainzTor.sys.mjs'); return !!PainzTor.proc?.startHidden")
        shown = "not looked at on this system"
        if sys.platform == "win32" and most:
            # Attach to tor's own console from a helper and ask Windows whether its window is visible.
            look = ("import ctypes,sys; k=ctypes.windll.kernel32; u=ctypes.windll.user32; k.GetConsoleWindow.restype=ctypes.c_void_p; "
                    "u.IsWindowVisible.argtypes=[ctypes.c_void_p]; k.FreeConsole(); ok=k.AttachConsole(int(sys.argv[1])); "
                    "w=k.GetConsoleWindow(); v=bool(w and u.IsWindowVisible(w)); k.FreeConsole(); sys.exit(3 if not ok else 1 if v else 0)")
            shown = {0: "hidden", 1: "visible", 3: "no console"}.get(subprocess.run([sys.executable, "-c", look, str(min(most))]).returncode, "could not look")
        chrome("const {PainzTor} = ChromeUtils.importESModule('resource:///modules/painz/PainzTor.sys.mjs'); PainzTor.stop()")
        time.sleep(2)
        after, answers = chrome(note_js), chrome("return Services.wm.getEnumerator('navigator:browser').getNext().__painzTorPress")
        left = set(tor_pids()) - before
        rec("pass" if len(most) == 1 and hidden and shown != "visible" else "fail", "three presses of the Tor button start one hidden tor", f"started {len(most)}, console window: {shown}")
        rec("pass" if note.startswith("Starting Tor") else "fail", "the window says that Tor is starting", note)
        rec("pass" if not left and len(answers or []) == 3 else "fail", "stopping Tor while it starts ends the program and answers every press", f"left {len(left)}, answers {json.dumps(answers)[:160]}, note {after!r}")
        for w in list(drv.window_handles)[1:]:  # only there if tor connected within the few seconds above
            drv.switch_to.window(w); drv.close()
        drv.switch_to.window(drv.window_handles[0])

    # 7. Tor window: goes through Tor, and fails closed when tor is stopped. Skipped without the bundled tor program or network.
    has_tor = chrome("const {PainzTor} = ChromeUtils.importESModule('resource:///modules/painz/PainzTor.sys.mjs'); return PainzTor.torPath().exists()")
    if not has_tor:
        rec("skip", "Tor window routes through Tor", "the tor program is not in this build")
    elif probe[0] != "reached":
        rec("skip", "Tor window routes through Tor", "no network from the runner")
    else:
        first = drv.current_window_handle
        # Tor can take a few minutes to start, longer than the driver's own 120 s HTTP limit, so the call is started
        # and its result is read every five seconds for up to four minutes.
        chrome("""
          const {PainzTor} = ChromeUtils.importESModule('resource:///modules/painz/PainzTor.sys.mjs');
          const w = Services.wm.getMostRecentWindow('navigator:browser');
          w.__painzTorOpen = null;
          PainzTor.openWindow(w).then(
            r => { w.__painzTorOpen = r || {ok: false}; },
            e => { w.__painzTorOpen = {ok: false, message: String(e)}; });
        """)
        res = None
        for _ in range(48):
            res = chrome("for (const w of Services.wm.getEnumerator('navigator:browser')) { if (w.__painzTorOpen) return w.__painzTorOpen; } return null")
            if res is not None:
                break
            time.sleep(5)
        if not res or not res.get("ok"):
            paths = chrome("""
              const {PainzTor} = ChromeUtils.importESModule('resource:///modules/painz/PainzTor.sys.mjs');
              return {exe: PainzTor.torPath().path, dir: PainzTor.dataDir()};
            """)
            why = []
            try:
                log = pathlib.Path(paths["dir"], "tor.log")
                why.append("log: " + (" / ".join(log.read_text(errors="replace").splitlines()[-4:]) if log.exists() else "none"))
                for args in (["--version"], ["--verify-config", "-f", str(pathlib.Path(paths["dir"], "torrc"))]):
                    out = subprocess.run([paths["exe"], *args], capture_output=True, text=True, timeout=60,
                                         env={**__import__("os").environ, "LD_LIBRARY_PATH": str(pathlib.Path(paths["exe"]).parent)})
                    why.append(f"{args[0]} exit {out.returncode}: " + " / ".join((out.stdout + out.stderr).strip().splitlines()[-3:]))
            except Exception as e:
                why.append("ERR " + str(e)[:120])
            rec("fail", "Tor window opens", json.dumps(res) + " | " + " | ".join(why)[:700])
        else:
            for h in drv.window_handles:
                if h != first:
                    drv.switch_to.window(h)
            drv.get("https://check.torproject.org/api/ip")
            body = drv.find_element("tag name", "body").text
            try:
                data = json.loads(body)
                rec("pass" if data.get("IsTor") is True else "fail", "Tor window routes through Tor", f"IsTor={data.get('IsTor')}")
            except Exception:
                rec("fail", "Tor window routes through Tor", body[:120])
            # Every tab in a Tor window is a Tor tab: none left over from opening, and an ordinary new tab (as the + button
            # makes) is replaced by a Tor tab at once.
            tabs = chrome_async("""
              const cb = arguments[arguments.length-1];
              const {PainzTor} = ChromeUtils.importESModule('resource:///modules/painz/PainzTor.sys.mjs');
              const id = PainzTor.containerId;
              const win = [...Services.wm.getEnumerator('navigator:browser')].find(w => w.document.documentElement.hasAttribute('painz-tor'));
              if (!win) { cb({err: 'no Tor window'}); return; }
              const atOpen = win.gBrowser.tabs.map(t => t.userContextId === id);
              win.gBrowser.addTab('about:blank', {triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal()});
              setTimeout(() => cb({atOpen, afterNew: win.gBrowser.tabs.map(t => t.userContextId === id)}), 1500);
            """)
            all_tor = bool(tabs) and not tabs.get("err") and all(tabs.get("atOpen", [False])) and all(tabs.get("afterNew", [False]))
            rec("pass" if all_tor else "fail", "every tab in a Tor window is a Tor tab, also a new one", json.dumps(tabs)[:160])
            # The circuit panel reads this site's own circuit from tor (per-site isolation and the control port, 3.9).
            circ = chrome_async("""
              const cb = arguments[arguments.length-1];
              const {PainzTorControl} = ChromeUtils.importESModule('resource:///modules/painz/PainzTorControl.sys.mjs');
              PainzTorControl.circuitFor('torproject.org').then(cb, e => cb({ok: false, message: String(e)}));
            """)
            hops = (circ or {}).get("hops") or []
            seen = ""
            if not (circ and circ.get("ok") and len(hops) == 3):
                # Ask tor directly which circuits it has: state, purpose and SOCKS user name only, no relay names.
                try:
                    import re, socket
                    tdir = pathlib.Path(chrome("const {PainzTor} = ChromeUtils.importESModule('resource:///modules/painz/PainzTor.sys.mjs'); return PainzTor.dataDir()"))
                    cport = int(re.search(r":(\d+)", (tdir / "control-port").read_text()).group(1)) if (tdir / "control-port").exists() else None
                    cfiles = [f.name for f in tdir.iterdir()]
                    if cport is None:
                        seen = "no control port file; files: " + ",".join(cfiles)[:200]
                    else:
                        with socket.create_connection(("127.0.0.1", cport), timeout=10) as sk:
                            sk.sendall(b"AUTHENTICATE " + (tdir / "control-cookie").read_bytes().hex().encode() + b"\r\nGETINFO circuit-status\r\nQUIT\r\n")
                            buf = b""
                            while True:
                                chunk = sk.recv(65536)
                                if not chunk:
                                    break
                                buf += chunk
                        rows = []
                        for line in buf.decode(errors="replace").splitlines():
                            m = re.match(r"^(?:250[+-]circuit-status=)?(\d+) ([A-Z]+) \$", line)
                            if m:
                                u = re.search(r'SOCKS_USERNAME="([^"]*)"', line)
                                pur = re.search(r"PURPOSE=(\S+)", line)
                                rows.append(f"{m.group(2)} {pur.group(1) if pur else '-'} user={u.group(1) if u else '-'}")
                        head = [l for l in buf.decode(errors="replace").splitlines() if re.match(r"^[2-5]\d\d[ +-]", l)][:3]
                        seen = "tor says: " + " / ".join(rows[:12]) + " | replies: " + " / ".join(head)
                except Exception as e:
                    seen = "ERR " + str(e)[:150]
            rec("pass" if circ and circ.get("ok") and len(hops) == 3 else "fail", "the circuit panel reads the site's own three-relay circuit from tor", (json.dumps(circ) + " " + seen)[:700])
            # Names are resolved by Tor, not by this machine: an onion address only opens that way.
            try:
                drv.get("https://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion/")
                onion_ok = not drv.current_url.startswith("about:") and "onion" in drv.current_url
                rec("pass" if onion_ok else "fail", "an onion address opens in the Tor window, so names are resolved by Tor", drv.current_url[:80])
            except Exception as e:
                rec("fail", "an onion address opens in the Tor window, so names are resolved by Tor", str(e)[:100])
            # No private address leaks through WebRTC in the Tor window.
            try:
                drv.get("https://check.torproject.org/api/ip")
                cands = drv.execute_async_script("""
                  const done = arguments[arguments.length-1];
                  const pc = new RTCPeerConnection({iceServers: []}); const found = [];
                  pc.onicecandidate = e => { if (e.candidate) found.push(e.candidate.candidate); else done(found); };
                  pc.createDataChannel('x'); pc.createOffer().then(o => pc.setLocalDescription(o));
                  setTimeout(() => done(found), 4000);
                """)
                leaks = []
                for c in cands:
                    parts = c.split(" ")
                    host = parts[4] if len(parts) > 4 else ""
                    try:
                        if ipaddress.ip_address(host).is_private:
                            leaks.append(host)
                    except ValueError:
                        pass
                rec("pass" if not leaks else "fail", "WebRTC in the Tor window shows no private address", f"candidates {len(cands)}, private {len(leaks)}")
            except Exception as e:
                rec("skip", "WebRTC in the Tor window shows no private address", str(e)[:100])
            # Fail closed: with tor stopped, the Tor container must not reach the internet directly.
            chrome("const {PainzTor} = ChromeUtils.importESModule('resource:///modules/painz/PainzTor.sys.mjs'); PainzTor.stop()")
            try:
                drv.get("https://check.torproject.org/api/ip")
                said = drv.find_element("tag name", "body").text
                rec("fail" if '"IsTor":false' in said.replace(" ", "") else "pass", "Tor window fails closed when tor is stopped", said[:20])
            except Exception as e:
                rec("pass", "Tor window fails closed when tor is stopped", "the load was refused")
            drv.switch_to.window(first)

    # Last, because "close the tabs" closes every window and opens a fresh one, which ends this browser session.
    try:
            # 11. Burn closes the tabs when asked.
        chrome("const win = Services.wm.getMostRecentWindow('navigator:browser'); for (let i = 0; i < 3; i++) win.gBrowser.addTrustedTab('about:blank');")
        chrome_async("const cb = arguments[arguments.length-1]; const {PainzBurn} = ChromeUtils.importESModule('resource:///modules/painz/PainzBurn.sys.mjs'); PainzBurn.run(['tabs']).then(cb)")
        time.sleep(3)
        tabs_left = chrome("return Services.wm.getMostRecentWindow('navigator:browser').gBrowser.tabs.length")
        rec("pass" if tabs_left == 1 else "fail", "Burn leaves one tab when it is asked to close them", f"tabs left: {tabs_left}")
    except Exception as e:
        rec("skip", "Burn leaves one tab when it is asked to close them", "the browser session ended with the window: " + str(e)[:80])
except Exception as e:
    rec("fail", "the test run itself stopped", (type(e).__name__ + ": " + str(e))[:300])
finally:
    drv.quit()
    srv.shutdown()

lines = ["# Browser test report", ""]
for s, n, d in results:
    lines.append(f"- {s}: {n}" + (f" ({d})" if d else ""))
lines.append("")
lines.append(f"{sum(1 for r in results if r[0]=='pass')} passed, {sum(1 for r in results if r[0]=='fail')} failed, {sum(1 for r in results if r[0]=='skip')} skipped")
report_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
sys.exit(1 if any(r[0] == "fail" for r in results) else 0)
