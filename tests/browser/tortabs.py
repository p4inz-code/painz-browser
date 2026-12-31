"""Tor in ordinary tabs, on real onion sites: every way a person gets to one, and what must not happen on the way.
Usage: tortabs.py <app-dir> <geckodriver> <report.md> [<capture.pcap>]
Every case starts in an ordinary window, because that is where people are. See tor.py for the capture."""
import json, os, pathlib, signal, sys, tempfile, time, uuid

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from kit import Painz, finish, rec, serve

pcap = pathlib.Path(sys.argv[4]) if len(sys.argv) > 4 else None
HOST = "duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion"
ONION = f"https://{HOST}/"
CHECK = "https://check.torproject.org/api/ip"
TOR = "const {PainzTor} = ChromeUtils.importESModule('resource:///modules/painz/PainzTor.sys.mjs');"
tag = uuid.uuid4().hex[:8]
SECRET = f"pztab{tag}.torproject.org"  # used only in a Tor tab
profile = tempfile.mkdtemp(prefix="painz-tortabs-test-")
port = serve()

TABS = """const out = []; for (const w of Services.wm.getEnumerator('navigator:browser')) for (const t of w.gBrowser.tabs) { const l = t.linkedBrowser;
  out.push({url: l.currentURI.spec, tor: PainzTor.isTorTab(t), at: t._tPos, front: t.selected, own: w.document.documentElement.hasAttribute('painz-tor'), id: l.browserId,
    done: !l.webProgress.isLoadingDocument && !/^about:/.test(l.documentURI?.spec || 'about:'), title: t.label}); } return out;"""


def tabs():
    return b.js(TOR + TABS)


def opened(part, seconds=170):
    """Waits until a Tor tab has finished loading an address with this part, and says how it went."""
    t0 = time.time()
    while True:
        all_ = tabs()
        got = [t for t in all_ if part in t["url"] and t["tor"] and t["done"]]
        if got or time.time() - t0 > seconds:
            bad = [t["url"][:60] for t in all_ if part in t["url"] and not t["tor"]]
            t = got[0] if got else {}
            return bool(got) and not bad, {"seconds": round(time.time() - t0), "title": t.get("title", "")[:40], "same window": not t.get("own", True), "place": t.get("at"), "in front": t.get("front")}
        time.sleep(1)


def fresh():
    """Back to one ordinary tab, with Tor ended."""
    b.js("const keep = win.gBrowser.addTrustedTab('about:blank'); win.gBrowser.selectedTab = keep; for (const t of [...win.gBrowser.tabs]) if (t !== keep) win.gBrowser.removeTab(t, {animate: false});")
    for _ in range(20):
        time.sleep(0.5)
        if not b.js(TOR + "return !!PainzTor.proc"):
            break
    b.d.switch_to.window(b.d.window_handles[-1])


def go(tab_ok, what, detail, more=True):
    rec(bool(tab_ok and more), what, json.dumps(detail))


TYPE = "win.gURLBar.focus(); win.gURLBar.value = arguments[0]; win.gURLBar.handleCommand();"
b = Painz(profile, {"painz.tor.enabled": False})
try:
    # 1. The person's own case: Tor features never switched on, tor not running, an onion address in the address bar.
    before = len(tabs())
    b.js(TYPE, ONION + "?q=typed")
    time.sleep(1.2)
    note = b.js("return {note: win.document.getElementById('painz-note')?.textContent || '', bar: win.gURLBar.value}")
    ok, d = opened("q=typed")
    go(ok, "an onion address typed in an ordinary tab opens in that tab, with Tor off before", {**d, **note}, d["same window"] and len(tabs()) == before and "Starting Tor" in note["note"] and HOST in note["bar"])
    look = b.js("return {accent: win.document.documentElement.hasAttribute('painz-tor-tab'), net: win.document.getElementById('painz-status-net').textContent, chip: win.document.getElementById('painz-status-fp').textContent}")
    rec(look == {"accent": True, "net": "Through Tor", "chip": "Tor tab"}, "the window says that this tab uses Tor", json.dumps(look))

    # 2. An ordinary tab next to it stays ordinary.
    old = set(b.d.window_handles)
    b.js("win.gBrowser.selectedTab = win.gBrowser.addTrustedTab('about:blank')")
    time.sleep(1)
    b.d.switch_to.window((set(b.d.window_handles) - old).pop())
    b.d.get(CHECK)
    direct = json.loads(b.d.find_element("tag name", "body").text)
    net = b.js("return win.document.getElementById('painz-status-net').textContent")
    rec(direct["IsTor"] is False and net == "Not through Tor", "an ordinary tab next to a Tor tab keeps its own route", json.dumps({"IsTor": direct["IsTor"], "status": net}))

    # 3. The Tor button on a page that is open: the same page, in the same place, through Tor.
    place = b.js("return win.gBrowser.selectedTab._tPos")
    b.js("win.document.getElementById('painz-tor-button').doCommand()")
    ok, d = opened("check.torproject.org")
    seen = {}
    for h in b.d.window_handles:
        b.d.switch_to.window(h)
        if b.d.current_url.startswith(CHECK):
            seen = json.loads(b.d.find_element("tag name", "body").text)
    go(ok, "the Tor button sends the tab in front through Tor", {**d, "IsTor": seen.get("IsTor"), "was at": place}, seen.get("IsTor") is True and seen.get("IP") != direct["IP"] and d["place"] == place)
    b.js("win.document.getElementById('painz-tor-button').doCommand()")
    time.sleep(3)
    panel = b.js("const f = win.document.querySelector('#painz-tor-circuit-panel iframe'); return f ? [...f.contentDocument.querySelectorAll('button')].map(x => x.textContent) : []")
    rec("Stop using Tor in this tab" in panel and "New identity" in panel, "pressed in a Tor tab the button shows the circuit and the way out", json.dumps(panel))
    b.js("win.document.getElementById('painz-tor-circuit-panel').hidePopup();" + TOR + "PainzTor.leaveTor(win)")
    time.sleep(1)
    left = b.js(TOR + "return {tor: PainzTor.isTorTab(win.gBrowser.selectedTab), url: win.gBrowser.selectedBrowser.currentURI.spec, net: win.document.getElementById('painz-status-net').textContent}")
    rec(not left["tor"] and "torproject" not in left["url"] and left["net"] == "Not through Tor", "leaving Tor gives an empty ordinary tab and does not load the page again", json.dumps(left))

    # 4. A search with the onion engine from the address bar, which is what the person did.
    fresh()
    b.wait("const {SearchService: S} = ChromeUtils.importESModule('moz-src:///toolkit/components/search/SearchService.sys.mjs'); await S.init(); for (let i = 0; i < 20 && !S.getEngineByName('DuckDuckGo Onion'); i++) await new Promise(r => win.setTimeout(r, 300)); await S.setDefault(S.getEngineByName('DuckDuckGo Onion'), S.CHANGE_REASON.USER); return S.defaultEngine.name")
    b.js(TYPE, f"hie{tag}")
    ok, d = opened(f"q=hie{tag}")
    go(ok, "a search with the onion engine opens in the same tab", d, d["same window"])
    b.js(TYPE, f"zweite{tag}")
    ok, d = opened(f"q=zweite{tag}", 90)
    go(ok, "a second search in that tab stays on Tor", d, d["same window"])

    # 5. A bookmark, an http address, a tab from Firefox's own container menu, and a link sent through Tor.
    b.js("win.openTrustedLinkIn(arguments[0], 'tab')", ONION + "?q=bookmark")
    ok, d = opened("q=bookmark", 120)
    go(ok, "a bookmark to an onion site opens through Tor", d, d["same window"])
    b.js("win.openTrustedLinkIn(arguments[0], 'tab')", f"http://{HOST}/?q=http")
    ok, d = opened("q=http", 120)
    go(ok, "an onion address with http opens through Tor", d, d["same window"])
    fresh()
    b.js(TOR + "win.gBrowser.selectedTab = win.gBrowser.addTab(arguments[0], {userContextId: PainzTor.containerId, triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal()})", ONION + "?q=menu")
    ok, d = opened("q=menu")
    go(ok, "a Tor tab opened from the container menu starts Tor and loads", d)
    item = b.js("const i = win.document.getElementById('painz-open-through-tor'); return i ? i.getAttribute('label') + '|' + i.previousElementSibling.id : ''")
    b.js(TOR + "PainzTor.useTor(win, {url: arguments[0], keep: true, select: false})", ONION + "?q=link")
    ok, d = opened("q=link", 120)
    go(ok and "Through Tor" in item, "a link can be opened through Tor in a tab of its own", {**d, "item": item}, d["in front"] is False)

    # 6. A site that sends you to an onion address asks first, and its own page stays.
    old = set(b.d.window_handles)
    b.js("win.gBrowser.selectedTab = win.gBrowser.addTrustedTab('about:blank')")
    time.sleep(1)
    b.d.switch_to.window((set(b.d.window_handles) - old).pop())
    b.d.get(f"http://127.0.0.1:{port}/")
    b.d.execute_script("location.href = arguments[0]", ONION + "?q=site")
    time.sleep(4)
    bar = "const n = win.gBrowser.getNotificationBox(win.gBrowser.selectedBrowser).getNotificationWithValue('painz-onion'); const c = n && win.getComputedStyle(n);"
    asked = b.js(bar + "const d = win.document.createElement('i'); d.style.color = 'var(--painz-surface2)'; win.document.documentElement.append(d); const want = win.getComputedStyle(d).color; d.remove(); return n && {is: c.backgroundColor, want, font: c.fontFamily}")
    early = any("q=site" in t["url"] for t in tabs())
    rec(asked and not early, "a site that sends you to an onion address gets a question first", json.dumps({"asked": bool(asked), "opened": early}))
    rec(asked and asked["is"] == asked["want"] and "Plex" in asked["font"], "the bar wears the palette and the Painz font", json.dumps(asked))
    b.js(bar + "(n?.buttonContainer?.querySelector('button') || n?.querySelector('button'))?.click()")
    ok, d = opened("q=site", 120)
    go(ok, "its button opens the address through Tor and keeps the page that asked", d, any(str(port) in t["url"] for t in tabs()))

    # 7. A private window.
    b.js("ChromeUtils.importESModule('resource:///modules/BrowserWindowTracker.sys.mjs').BrowserWindowTracker.openWindow({private: true, openerWindow: win})")
    time.sleep(5)
    private = b.js("return ChromeUtils.importESModule('resource://gre/modules/PrivateBrowsingUtils.sys.mjs').PrivateBrowsingUtils.isWindowPrivate(win)")
    b.js(TYPE, ONION + "?q=private")
    ok, d = opened("q=private", 120)
    go(ok and private, "an onion address in a private window opens in that tab", d, d["same window"])
    b.js("win.close()")
    time.sleep(2)
    b.d.switch_to.window(b.d.window_handles[0])

    # 8. tor is killed while a Tor tab is open: the next page waits and loads by itself, never directly.
    fresh()
    b.js(TOR + "PainzTor.useTor(win, {url: arguments[0]})", ONION + "?q=before")
    opened("q=before")
    pid = b.js(TOR + "return PainzTor.proc.pid")
    os.kill(pid, getattr(signal, "SIGKILL", signal.SIGTERM))
    b.js(TYPE, f"https://{SECRET}/")
    time.sleep(1)
    b.js(TYPE, CHECK + "?killed")
    ok, d = opened("?killed")
    seen = {}
    for h in b.d.window_handles:
        b.d.switch_to.window(h)
        if "?killed" in b.d.current_url:
            seen = json.loads(b.d.find_element("tag name", "body").text)
    go(ok, "when Tor is killed the next page waits for it and loads by itself", {**d, "IsTor": seen.get("IsTor")}, seen.get("IsTor") is True)

    # 9. tor can not start: the page says why, with one button, and nothing goes out.
    b.js(TOR + "PainzTor.stop(); win.pzPath = PainzTor.torPath; PainzTor.torPath = () => { const f = win.pzPath.call(PainzTor); f.leafName = 'not-there'; return f; }")
    b.js(TYPE, CHECK + "?blocked")
    time.sleep(4)
    fail = "const n = win.gBrowser.getNotificationBox(win.gBrowser.selectedBrowser).getNotificationWithValue('painz-tor-failed'); const btn = n?.buttonContainer?.querySelector('button') || n?.querySelector('button');"
    said = b.js(fail + "return {asked: !!n, button: btn?.textContent || btn?.getAttribute('label') || '', address: win.gURLBar.value}")
    out = any("?blocked" in t["url"] and t["done"] for t in tabs())
    rec(said["asked"] and "?blocked" in said["address"] and not out, "when Tor can not start the tab says so and keeps the address", json.dumps(said))
    b.js(TOR + "PainzTor.torPath = win.pzPath;" + fail + "btn.click()")
    ok, d = opened("?blocked")
    go(ok, "Try again loads the page once Tor can start", d)

    # 10. What an ordinary window would keep.
    old = set(b.d.window_handles)
    b.js(TOR + "PainzTor.useTor(win, {url: 'https://www.eff.org/', keep: true, select: true})")
    opened("eff.org")
    b.d.switch_to.window((set(b.d.window_handles) - old).pop())
    b.d.execute_script("document.cookie = 'pzid=1; max-age=9999'")
    time.sleep(3)
    urls = [ONION + "?q=typed", ONION + f"?q=hie{tag}", ONION + "?q=bookmark", ONION + "?q=site", ONION + "?q=before", "https://www.eff.org/", CHECK + "?killed"]
    kept = b.wait("const {PlacesUtils} = ChromeUtils.importESModule('resource://gre/modules/PlacesUtils.sys.mjs'); const out = []; for (const u of a[0]) if (await PlacesUtils.history.fetch(u)) out.push(u); return out;", urls)
    rec(kept == [], "pages in Tor tabs are not in the history", json.dumps(kept))
    forms = b.wait("const {FormHistory} = ChromeUtils.importESModule('resource://gre/modules/FormHistory.sys.mjs'); return (await FormHistory.search(['value'], {})).map(r => r.value).filter(v => v.includes(a[0]))", tag)
    rec(forms == [], "searches in Tor tabs are not remembered", json.dumps(forms))
    b.wait("await ChromeUtils.importESModule('resource:///modules/sessionstore/SessionSaver.sys.mjs').SessionSaver.run()")
    disk = b.wait("""const out = []; const dir = Services.dirsvc.get('ProfD', Ci.nsIFile).path;
      for (const f of ['sessionstore-backups/recovery.jsonlz4', 'sessionstore-backups/recovery.baklz4']) { const p = PathUtils.join(dir, ...f.split('/')); if (await IOUtils.exists(p)) out.push(await IOUtils.readUTF8(p, {decompress: true})); } return out.join('')""")
    hits = [w for w in (HOST, "eff.org", "?killed") if w in disk]
    rec(len(disk) > 50 and not hits, "Tor tabs are not in the saved session", json.dumps({"characters": len(disk), "found": hits}))
    cache = b.wait("""const out = []; for (const id of [ChromeUtils.importESModule('resource:///modules/painz/PainzTor.sys.mjs').PainzTor.containerId]) {
      const st = Services.cache2.diskCacheStorage(Services.loadContextInfo.custom(false, {userContextId: id}));
      await new Promise(done => st.asyncVisitStorage({onCacheStorageInfo() {}, onCacheEntryInfo(uri, e, size, a1, a2, a3, a4, pinned, info) { out.push(uri.spec); }, onCacheEntryVisitCompleted() { done(); }, QueryInterface: ChromeUtils.generateQI(['nsICacheStorageVisitor'])}, true)); } return out""")
    rec(isinstance(cache, list) and not cache, "pages in Tor tabs are not in the disk cache", json.dumps(cache)[:200])

    # 11. New identity from an ordinary window with a Tor tab.
    r = b.wait(TOR + "return await PainzTor.newIdentity(win)") or {}
    now = tabs()
    jar = TOR + "return [0, 1].flatMap(p => Services.cookies.getCookiesWithOriginAttributes(JSON.stringify({userContextId: PainzTor.containerId, privateBrowsingId: p}))).length"
    rec(r.get("ok") and sum(t["tor"] for t in now) == 1 and not any(t["own"] for t in now) and b.js(jar) == 0, "New identity leaves one fresh Tor tab in the same window", json.dumps({"tabs": len(now), "tor": sum(t["tor"] for t in now), "cookies": b.js(jar), "r": r}))

    # 12. Closing the last Tor tab.
    old = set(b.d.window_handles)
    b.js(TOR + "PainzTor.useTor(win, {url: 'https://www.eff.org/', keep: true, select: true})")
    opened("eff.org")
    b.d.switch_to.window((set(b.d.window_handles) - old).pop())
    b.d.execute_script("document.cookie = 'pzid2=1; max-age=9999'")
    had = b.js(jar)
    fresh()
    time.sleep(3)
    end = b.js(TOR + "return {tor: !!PainzTor.proc, closed: win.SessionStore ? JSON.stringify(win.SessionStore.getClosedTabData(win)) : ''}")
    n = b.js(jar)
    rec(had > 0 and n == 0 and not end["tor"], "closing the last Tor tab ends Tor and deletes its cookies", json.dumps({"before": had, "after": n, "tor runs": end["tor"]}))
    rec(".onion" not in end["closed"] and "eff.org" not in end["closed"], "a closed Tor tab is not in the list of closed tabs", f"{len(end['closed'])} characters read")
    b.quit()

    if pcap and pcap.exists():
        time.sleep(3)
        data = pcap.read_bytes().lower()
        there = lambda h: b"".join(bytes([len(x)]) + x.encode() for x in h.split(".")) in data or h.encode() in data
        rec(there("check.torproject.org"), "the capture sees a name used in an ordinary tab (so it can see a leak)")
        leaks = [h for h in (HOST, SECRET, "eff.org") if there(h)]
        rec(not leaks, "no name used in a Tor tab leaves outside Tor", json.dumps(leaks))
    else:
        rec("skip", "no name used in a Tor tab leaves outside Tor", "no capture was given")
except Exception as e:
    rec("fail", "the test run itself stopped", (type(e).__name__ + ": " + str(e))[:400] + f" line {e.__traceback__.tb_lineno}")
finally:
    try:
        b.quit()
    except Exception:
        pass
finish("Tor in ordinary tabs")
