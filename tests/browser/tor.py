"""Tor on a real connection, in a finished Painz: does the traffic go through Tor, and does anything go around it?
Usage: tor.py <app-dir> <geckodriver> <report.md> [<capture.pcap>]
The capture is made outside this script (tcpdump on every interface). Names made up for this run are looked for in it: a name
that was only used in a Tor window must not be in it in the clear, and a name used in an ordinary window must be."""
import json, os, pathlib, re, signal, subprocess, sys, tempfile, time, uuid

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from kit import Painz, finish, rec, serve

pcap = pathlib.Path(sys.argv[4]) if len(sys.argv) > 4 else None
CHECK = "https://check.torproject.org/api/ip"
ONION = "https://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion/"
TOR = "const {PainzTor} = ChromeUtils.importESModule('resource:///modules/painz/PainzTor.sys.mjs');"
tag = uuid.uuid4().hex[:8]
name = lambda what: f"pz{what}{tag}.torproject.org"
profile = tempfile.mkdtemp(prefix="painz-tor-test-")


def captured(host):
    """Whether the capture has this name, as a DNS question or in the clear (the server name of a TLS or QUIC hello)."""
    data = pcap.read_bytes().lower()
    dns = b"".join(bytes([len(p)]) + p.encode() for p in host.split("."))
    return dns in data or host.encode() in data


def visit(url):
    try:
        b.d.get(url)
        return b.d.find_element("tag name", "body").text
    except Exception as e:
        return "ERR " + str(e).split("\n")[0][:160]


def ip():
    text = visit(CHECK)
    try:
        return json.loads(text)
    except ValueError:
        return {"err": text[:160]}


def settled():
    """What the check page says once the page that waited for Tor has loaded by itself."""
    for _ in range(60):
        try:
            return json.loads(b.d.find_element("tag name", "body").text)
        except Exception:
            time.sleep(2)
    return {"err": "never loaded"}


def tor_pids():
    if sys.platform == "win32":
        ask = "Get-CimInstance Win32_Process -Filter \"Name='tor.exe'\" | ForEach-Object { \"$($_.ProcessId) $($_.CommandLine)\" }"
        out = subprocess.run(["powershell", "-NoProfile", "-Command", ask], capture_output=True, text=True, creationflags=0x08000000).stdout
        return [int(l.split(None, 1)[0]) for l in out.splitlines() if "torrc" in l and pathlib.Path(profile).name in l]
    out = subprocess.run(["ps", "-eo", "pid=,args="], capture_output=True, text=True).stdout
    return [int(l.split(None, 1)[0]) for l in out.splitlines() if "torrc" in l and profile in l]


def open_tor():
    before = set(b.d.window_handles)
    r = b.wait(TOR + "return await PainzTor.openWindow(win)") or {}
    if r.get("ok"):
        b.d.switch_to.window([h for h in b.d.window_handles if h not in before][-1])
    return r


def circuit(site):
    for _ in range(10):
        r = b.wait("const {PainzTorControl} = ChromeUtils.importESModule('resource:///modules/painz/PainzTorControl.sys.mjs'); return await PainzTorControl.circuitFor(a[0])", site) or {}
        if r.get("ok"):
            return [h.get("fp") or h.get("nick") or json.dumps(h, sort_keys=True) for h in r["hops"]]
        time.sleep(1)
    return []


port = serve()
b = Painz(profile, {"painz.tor.enabled": True})
try:
    plain = b.d.current_window_handle
    direct = ip()
    rec(direct.get("IsTor") is False, "an ordinary window goes out directly", json.dumps({"IsTor": direct.get("IsTor"), "err": direct.get("err")}))
    visit(f"https://{name('plain')}/")
    t0 = time.time()
    r = open_tor()
    rec(bool(r.get("ok")), "the Tor window opens", f"{time.time() - t0:.0f} s, {json.dumps(r)[:200]}")
    if not r.get("ok"):
        raise SystemExit
    tor_win = b.d.current_window_handle
    via = ip()
    rec(via.get("IsTor") is True and via.get("IP") != direct.get("IP"), "the Tor project sees the Tor window as Tor, from another address", json.dumps({"IsTor": via.get("IsTor"), "err": via.get("err")}))

    b.d.switch_to.window(plain)
    again = ip()
    rec(again.get("IP") == direct.get("IP"), "an ordinary window keeps its own route while Tor is open", json.dumps({"IsTor": again.get("IsTor"), "err": again.get("err")}))
    b.d.switch_to.window(tor_win)

    # The toolbar of a Tor window is in the same order as an ordinary one, with the tabs at the side too, and shows its own accent.
    order = """return [...Services.wm.getEnumerator('navigator:browser')].map(w => ({tor: w.document.documentElement.hasAttribute('painz-tor'),
      ids: [...w.document.querySelectorAll('#nav-bar-customization-target > *')].filter(n => n.id && !n.id.startsWith('customizableui-special') && n.getBoundingClientRect().width).sort((a, b) => a.getBoundingClientRect().x - b.getBoundingClientRect().x).map(n => n.id),
      accent: w.getComputedStyle(w.document.documentElement).getPropertyValue('--painz-accent').trim()}))"""
    for how in ("top", "side"):
        if how == "side":
            b.js("Services.prefs.setBoolPref('sidebar.revamp', true); Services.prefs.setBoolPref('sidebar.verticalTabs', true)")
            time.sleep(3)
        bars = b.js(order)
        ids = {tuple(i for i in w["ids"] if i not in ("painz-onion-button", "firefox-view-button")) for w in bars}  # private windows have no recent browsing button
        rec(len(ids) == 1 and len(bars) == 2 and len({w["accent"] for w in bars}) == 2, f"a Tor window has the ordinary toolbar and its own accent, tabs at the {how}", "same order" if len(ids) == 1 else json.dumps(bars)[:900])
    b.js("Services.prefs.setBoolPref('sidebar.verticalTabs', false)")

    # What a page can try from inside a Tor window. None of these names may show in the capture.
    visit(CHECK)
    b.d.execute_async_script("""
      const [n, done] = arguments, go = f => { try { return Promise.resolve(f()).catch(() => 0); } catch (e) { return 0; } };
      for (const rel of ['dns-prefetch', 'preconnect', 'prefetch', 'icon']) {
        const l = document.createElement('link'); l.rel = rel; l.href = 'https://' + n.replace('X', rel.replace('-', '')) + '/x.png'; document.head.append(l);
      }
      new Image().src = 'https://' + n.replace('X', 'img') + '/x.png';
      go(() => new WebSocket('wss://' + n.replace('X', 'ws') + '/'));
      go(() => navigator.sendBeacon('https://' + n.replace('X', 'beacon') + '/', 'x'));
      go(() => typeof WebTransport === 'undefined' ? 0 : new WebTransport('https://' + n.replace('X', 'wt') + ':443/').ready);
      go(() => fetch('https://' + n.replace('X', 'fetch') + '/', {mode: 'no-cors'}));
      setTimeout(done, 15000);""", name("X"))
    visit(f"https://{name('nav')}/")
    b.js("const t = win.gBrowser.addTab(arguments[0], {userContextId: win.gBrowser.selectedTab.userContextId, triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal()}); win.setTimeout(() => win.gBrowser.removeTab(t), 8000)", f"https://{name('tab')}/")
    time.sleep(9)

    # WebRTC with a public STUN server would show the real address if it left Tor.
    visit(CHECK)
    cands = b.d.execute_async_script("""
      const done = arguments[arguments.length - 1], found = [];
      if (typeof RTCPeerConnection === 'undefined') { done([]); return; }
      const pc = new RTCPeerConnection({iceServers: [{urls: 'stun:stun.l.google.com:19302'}, {urls: 'stun:stun.cloudflare.com:3478'}]});
      pc.onicecandidate = e => { if (e.candidate) found.push(e.candidate.candidate); };
      pc.createDataChannel('x'); pc.createOffer().then(o => pc.setLocalDescription(o)); setTimeout(() => done(found), 10000);""")
    real = direct.get("IP") or "none"
    shown = [c for c in cands if real in c or " srflx " in c or not re.search(r"\.local ", c)]
    rec(not shown, "WebRTC in the Tor window gives no address away, STUN included", f"{len(cands)} candidates, {len(shown)} with an address")

    c1 = circuit("torproject.org")
    visit("https://www.eff.org/robots.txt")
    c2 = circuit("eff.org")
    rec(len(c1) == 3 and len(c2) == 3 and c1 != c2, "two sites use two different circuits of three relays", f"{len(c1)} and {len(c2)} relays, same: {c1 == c2}")
    b.js(TOR + "PainzTor.newCircuitForSite('torproject.org')")
    visit(CHECK + "?again")
    c3 = circuit("torproject.org")
    rec(len(c3) == 3 and c3 != c1, "New circuit for this site builds another circuit", f"{len(c3)} relays, same: {c3 == c1}")

    page = visit(ONION)
    if page.startswith("ERR"):
        page = visit(ONION)
    rec(b.d.current_url.startswith(ONION[:30]) and not page.startswith("ERR"), "an onion site opens", f"{b.d.title[:60]!r} {page[:80] if page.startswith('ERR') else ''}")

    # What stays on this computer.
    # Private cookies are not in Services.cookies.cookies, so both places are asked for by pattern.
    jar = "const jar = [0, 1].flatMap(p => Services.cookies.getCookiesWithOriginAttributes(JSON.stringify({userContextId: arguments[0], privateBrowsingId: p})));"
    cookie = jar + "return jar.length"
    cid = b.js(TOR + "return PainzTor.containerId")
    seen = "const {PlacesUtils} = ChromeUtils.importESModule('resource://gre/modules/PlacesUtils.sys.mjs'); const out = []; for (const u of a[0]) if (await PlacesUtils.history.fetch(u)) out.push(u); return out;"
    visit("https://www.eff.org/")
    time.sleep(3)
    kept = b.wait(seen, ["https://www.eff.org/", CHECK + "?again", ONION])
    rec(kept == [], "pages opened in a Tor window are not in the history", json.dumps(kept))
    b.d.execute_script("document.cookie = 'pzid=1; max-age=9999'")
    had = b.js(cookie, cid)
    r = b.wait(TOR + "return await PainzTor.newIdentity(win)") or {}
    b.d.switch_to.window(b.d.window_handles[-1])
    now, left = ip(), b.js(cookie, cid)
    rec(r.get("ok") and now.get("IsTor") is True and had > 0, "New identity works and stays on Tor", json.dumps({"before": had, "IsTor": now.get("IsTor"), "err": now.get("err"), "r": r})[:220])
    b.d.execute_script("document.cookie = 'pzid2=1; max-age=9999'")
    names = b.js(jar + "return jar.map(c => c.name)", cid)
    rec("pzid" not in names, "New identity forgets the cookies of the old one", json.dumps(names))

    # Pages on this computer are not reachable from a Tor window, so a site can not look for programs on it.
    visit(f"http://127.0.0.1:{port}/")
    direct_visit = b.d.title.startswith("painz")
    visit("https://www.eff.org/robots.txt")
    fetched = b.d.execute_async_script("""const done = arguments[1]; fetch(arguments[0], {mode: 'no-cors'}).then(() => done('reached'), () => done('refused')); setTimeout(() => done('no answer'), 8000)""", f"http://127.0.0.1:{port}/")
    rec(not direct_visit and fetched != "reached", "a site in a Tor window can not reach this computer", f"opened: {direct_visit}, from a page: {fetched}")

    # Tor dies: nothing may go out directly, and it comes back by itself.
    old = tor_pids()
    for p in old:
        os.kill(p, getattr(signal, "SIGKILL", signal.SIGTERM))
    dead = visit(f"https://{name('dead')}/")
    after = ip()
    rec("IP" not in after or after.get("IsTor") is True, "when Tor dies nothing goes out directly", json.dumps({"IsTor": after.get("IsTor")}) if "IP" in after else "refused")
    back = {}
    for _ in range(12):
        if b.js(TOR + "return PainzTor.running"):
            back = ip()
            break
        time.sleep(5)
    rec(back.get("IsTor") is True and tor_pids() and not set(old) & set(tor_pids()), "Tor starts again by itself", json.dumps({"IsTor": back.get("IsTor"), "err": back.get("err")}))
    b.js(TOR + "PainzTor.stop()")
    off = ip()
    rec("IP" not in off or off.get("IsTor") is True, "with Tor stopped nothing goes out directly", json.dumps({"IsTor": off.get("IsTor")}) if "IP" in off else "held")
    late = settled()
    rec(late.get("IsTor") is True, "a page asked for while Tor is stopped starts Tor and loads by itself", json.dumps(late)[:120])
    b.d.switch_to.window(plain)
    r = open_tor()
    back = ip() if r.get("ok") else {"err": json.dumps(r)}
    rec(back.get("IsTor") is True, "the Tor button brings Tor back after that", json.dumps({"IsTor": back.get("IsTor"), "err": back.get("err")}))

    # Closing the last Tor window ends tor and forgets what the Tor sites stored.
    visit("https://www.eff.org/")
    b.d.execute_script("document.cookie = 'pzid3=1; max-age=9999'")
    stored = b.js(cookie, cid)
    for h in [h for h in b.d.window_handles if h != plain]:
        b.d.switch_to.window(h)
        b.js("win.close()")
        time.sleep(1)
    b.d.switch_to.window(plain)
    time.sleep(4)
    rec(not tor_pids(), "closing the last Tor window ends tor", f"{len(tor_pids())} left")
    left = b.js(cookie, cid)
    rec(stored > 0 and left == 0, "closing the last Tor window forgets its cookies", f"{stored} before, {left} left")
    closed = b.js("return win.SessionStore ? JSON.stringify(win.SessionStore.getClosedWindowData()) + win.SessionStore.getBrowserState() : ''") or ""
    rec("eff.org" not in closed, "a closed Tor window can not be opened again from the list of closed windows", f"{len(closed)} characters read")

    b.quit()

    # The next start: the Tor container exists, but tor was not started. A tab in it (restored, or opened from a menu) must not
    # connect directly.
    b = Painz(profile, {"painz.tor.enabled": True})
    before = set(b.d.window_handles)
    b.js("const {ContextualIdentityService: S} = ChromeUtils.importESModule('resource://gre/modules/ContextualIdentityService.sys.mjs');"
         "const id = S.getPublicIdentities().find(i => i.name === 'Painz Tor').userContextId;"
         "win.gBrowser.selectedTab = win.gBrowser.addTab('about:blank', {userContextId: id, triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal()})")
    time.sleep(1)
    b.d.switch_to.window([h for h in b.d.window_handles if h not in before][-1])
    visit(f"https://{name('early')}/")
    early = ip()
    late = settled()
    rec(early.get("IsTor") is not False and late.get("IsTor") is True, "after a restart a tab in the Tor container waits for Tor and then loads", json.dumps({"at first": early.get("IsTor"), "then": late.get("IsTor")}))

    if pcap and pcap.exists():
        time.sleep(3)
        rec(captured(name("plain")), "the capture sees a name used in an ordinary window (so it can see a leak)")
        used = ["dnsprefetch", "preconnect", "prefetch", "icon", "img", "ws", "beacon", "wt", "fetch", "nav", "tab", "dead", "early"]
        leaks = [u for u in used if captured(name(u))]
        rec(not leaks, "no name used in a Tor window leaves outside Tor", f"{len(used)} ways tried, leaked: {leaks}")
        rec(not captured("duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion"), "the onion name is never asked for outside Tor")
    else:
        rec("skip", "no name used in a Tor window leaves outside Tor", "no capture was given")
except SystemExit:
    pass
except Exception as e:
    rec("fail", "the test run itself stopped", (type(e).__name__ + ": " + str(e))[:400])
finally:
    try:
        b.quit()
    except Exception:
        pass
finish("Tor on a real connection")
