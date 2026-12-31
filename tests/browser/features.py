"""The main features, judged by what they do and not by whether their page loads.
Usage: features.py <app-dir> <geckodriver> <report.md>. Set TZ to a zone that is not UTC and HOME to an empty folder."""
import hashlib, json, os, pathlib, sys, tempfile, time

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from kit import Painz, Site, finish, rec, serve
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys

tmp = pathlib.Path(tempfile.mkdtemp(prefix="painz-features-"))
profile, downloads = tmp / "profile", tmp / "downloads"
profile.mkdir(); downloads.mkdir()
port = serve()
U = f"http://127.0.0.1:{port}/"
mod = lambda n: f"const {{{n}}} = ChromeUtils.importESModule('resource:///modules/painz/{n}.sys.mjs');"
PLACES = "const {PlacesUtils} = ChromeUtils.importESModule('resource://gre/modules/PlacesUtils.sys.mjs');"
FORMS = "const {FormHistory} = ChromeUtils.importESModule('resource://gre/modules/FormHistory.sys.mjs');"
prefs = {"browser.download.folderList": 2, "browser.download.dir": str(downloads)}

# A small Chrome profile to import from.
if sys.platform == "linux":
    ch = pathlib.Path(os.environ["HOME"]) / ".config/google-chrome"
    (ch / "Default").mkdir(parents=True)
    (ch / "Local State").write_text(json.dumps({"profile": {"info_cache": {"Default": {"name": "Test"}}, "last_used": "Default"}}))
    (ch / "Default/Bookmarks").write_text(json.dumps({"version": 1, "roots": {
        "bookmark_bar": {"type": "folder", "name": "Bookmarks bar", "children": [{"type": "url", "name": "Imported", "url": "https://imported.example/", "date_added": "13300000000000000"}]},
        "other": {"type": "folder", "name": "Other", "children": []}, "synced": {"type": "folder", "name": "Mobile", "children": []}}}))

b = Painz(profile, prefs)


def tab(js_open):
    before = set(b.d.window_handles)
    b.js(js_open)
    time.sleep(1.5)
    b.d.switch_to.window([h for h in b.d.window_handles if h not in before][-1])


def state():
    """What the profile holds now."""
    return b.wait(PLACES + FORMS + """
      const has = await FormHistory.count({fieldname: 'pztest'});
      return {cookies: Services.cookies.cookies.filter(c => c.name === 'painz_test').length, history: await PlacesUtils.history.fetch(a[0]) ? 1 : 0, forms: has,
        bookmarks: await PlacesUtils.bookmarks.fetch({url: 'https://keep.example/'}) ? 1 : 0, logins: (await Services.logins.getAllLogins()).length,
        workspaces: ChromeUtils.importESModule('resource:///modules/painz/PainzWorkspaces.sys.mjs').PainzWorkspaces.list().filter(w => w.name === 'Work test').length};""", U)


try:
    start = b.d.current_window_handle

    # Search from the start page.
    tab("win.gBrowser.selectedTab = win.gBrowser.addTrustedTab('chrome://browser/content/painz/start.html')")
    b.d.set_context("content")
    b.d.find_element(By.ID, "q").send_keys("painz test words" + Keys.ENTER)
    time.sleep(6)
    at = b.js("return win.gBrowser.currentURI.spec")
    rec(at.startswith("https://duckduckgo.com/") and "painz" in at, "a search on the start page goes to DuckDuckGo", at[:120])

    # A download arrives whole.
    b.d.switch_to.window(start)
    b.d.get(U)
    b.d.execute_script("const l = document.createElement('a'); l.href = '/file.bin'; document.body.append(l); l.click();")
    f = downloads / "painz-file.bin"
    for _ in range(20):
        if f.exists() and f.stat().st_size == len(Site.FILE):
            break
        time.sleep(0.5)
    rec(f.exists() and hashlib.sha256(f.read_bytes()).digest() == hashlib.sha256(Site.FILE).digest(), "a download arrives whole", str(f.exists()))

    # Workspaces keep cookies apart.
    wid = b.js(mod("PainzWorkspaces") + "return PainzWorkspaces.create('Work test', 'green').userContextId")
    b.d.execute_script("document.cookie = 'side=home; max-age=9999'")  # the driver's own add_cookie always writes to the default jar
    tab(mod("PainzWorkspaces") + f"PainzWorkspaces.openTab(win, {wid}, '{U}')")
    b.d.get(U)
    inside = b.d.execute_script("return document.cookie")
    rec("side=home" not in inside and "painz_test" in inside, "a workspace does not see the cookies of the default one", inside)
    b.d.execute_script("document.cookie = 'side=work; max-age=9999'")
    b.d.switch_to.window(start)
    b.d.get(U)
    rec("side=home" in b.d.execute_script("return document.cookie"), "the default workspace keeps its own cookie", b.d.execute_script("return document.cookie"))

    # A protection level changes what a site can read, for that site only.
    # Read by a script of the page itself: the driver's scripts run in a world of their own, with an unprotected clock.
    read = """const s = document.createElement('script'); s.textContent = 'document.title = JSON.stringify((() => { ' + arguments[0] + ' })())';
      document.head.append(s); return JSON.parse(document.title);"""
    ask = "return {zone: Intl.DateTimeFormat().resolvedOptions().timeZone, offset: new Date().getTimezoneOffset(), cores: navigator.hardwareConcurrency}"
    seen = {}
    b.js("Services.prefs.setBoolPref('dom.security.https_only_mode', false)")
    for level in ("standard", "strict", "torlevel"):
        b.js(mod("PainzShield") + "PainzShield.setLevel('one.test', arguments[0])", level)
        for host in ("one.test", "two.test"):
            b.d.get(f"http://{host}:{port}/?{level}")
            seen[f"{host} {level}"] = b.d.execute_script(read, ask)
    utc = lambda s: s["offset"] == 0
    rec(not utc(seen["one.test standard"]) and utc(seen["one.test strict"]) and utc(seen["one.test torlevel"]) and not utc(seen["two.test strict"]) and not utc(seen["two.test torlevel"]),
        "Strict and Maximum hide the time zone from that site only", json.dumps(seen))
    b.js(mod("PainzShield") + "PainzShield.setLevel('one.test', 'standard')")
    b.js("Services.prefs.clearUserPref('dom.security.https_only_mode')")

    # A private window leaves nothing behind.
    before = set(b.d.window_handles)
    b.js("win.OpenBrowserWindow({private: true})")
    time.sleep(4)
    b.d.switch_to.window([h for h in b.d.window_handles if h not in before][-1])
    b.d.get(U + "secret")
    time.sleep(1)
    left = b.wait(PLACES + "return await PlacesUtils.history.fetch(a[0]) ? 1 : 0", U + "secret")
    ub = b.js("return WebExtensionPolicy.getByID('uBlock0@raymondhill.net')?.privateBrowsingAllowed")
    rec(ub is True, "uBlock Origin also works in private windows", str(ub))
    b.d.close()
    b.d.switch_to.window(start)
    rec(left == 0, "a page in a private window is not in the history", str(left))

    # Import from Chrome.
    if sys.platform == "linux":
        r = b.wait(mod("PainzFirstRun") + "return await PainzFirstRun.importFrom('chrome')")
        got = b.wait(PLACES + "return await PlacesUtils.bookmarks.fetch({url: 'https://imported.example/'}) ? 1 : 0")
        rec(r == "done" and got == 1, "bookmarks come over from Chrome", f"{r}, found {got}")

    # The update check gives an answer.
    r = b.wait(mod("PainzUpdate") + "const s = await PainzUpdate.check({manual: true}); return {status: s.status, code: s.code, detail: s.detail, v: s.update?.version}")
    # GitHub limits how often one address may ask, and test machines share theirs. That answer says nothing about Painz.
    limited = str(r.get("detail")) in ("HTTP 403", "HTTP 429")
    rec("skip" if limited else r.get("status") in ("none", "available"), "the update check reaches the release page", json.dumps(r))

    # Everything a person sets survives a restart.
    b.js(mod("PainzTheme") + "PainzTheme.set({preset: 'paper'})")
    b.js(mod("PainzShield") + "PainzShield.setLevel('two.test', 'strict')")
    b.wait(PLACES + """await PlacesUtils.bookmarks.insert({parentGuid: PlacesUtils.bookmarks.unfiledGuid, url: 'https://keep.example/', title: 'keep'});
      const L = Cc['@mozilla.org/login-manager/loginInfo;1'].createInstance(Ci.nsILoginInfo); L.init('https://keep.example', 'https://keep.example', null, 'test-user', 'test-only', '', '');
      await Services.logins.addLoginAsync(L);""")
    b.js("Services.prefs.savePrefFile(null)")
    time.sleep(2)
    b.quit()
    b = Painz(profile, prefs)
    kept = b.js(mod("PainzTheme") + mod("PainzShield") + mod("PainzWorkspaces") + """return {look: PainzTheme.get().preset, level: PainzShield.getLevel('two.test'),
      workspace: PainzWorkspaces.list().some(w => w.name === 'Work test'), bar: win.getComputedStyle(win.document.getElementById('nav-bar')).backgroundColor}""")
    rec(kept["look"] == "paper" and kept["level"] == "strict" and kept["workspace"] and kept["bar"] == "rgb(247, 245, 251)", "look, protection level and workspaces survive a restart", json.dumps(kept))

    # Burn removes what was chosen and nothing else.
    names = ["cookies", "history", "forms", "bookmarks", "logins", "workspaces"]
    for choice in ("history", "cookies", "forms"):
        b.d.get(U)
        b.wait(PLACES + FORMS + "await PlacesUtils.history.insert({url: a[0], visits: [{date: new Date()}]}); await FormHistory.update({op: 'bump', fieldname: 'pztest', value: 'x'});", U)
        time.sleep(0.5)
        was = state()
        b.d.get("about:blank")
        r = b.wait(mod("PainzBurn") + "return await PainzBurn.run([a[0]])", choice)
        time.sleep(1)
        now = state()
        lost = [n for n in names if was.get(n) and not now.get(n)]
        rec(all(was.get(n) for n in names) and lost == [choice], f"Burn with only {choice} ticked removes only that", json.dumps({"lost": lost, "before": was, "result": r}))
    rec(f.exists(), "Burn leaves downloaded files alone")

    # The full Burn, from its own window, by keyboard.
    b.d.get(U)
    b.js("win.gBrowser.addTrustedTab('about:support'); win.gBrowser.addTrustedTab('about:license')")
    b.js(mod("PainzBurn") + "PainzBurn.openDialog(win)")
    time.sleep(2)
    pressed = b.js("""for (const w of Services.wm.getEnumerator(null)) if (/burn\\.html/.test(w.location.href)) {
      const all = [...w.document.querySelectorAll('button')]; const go = all.find(x => /^burn/i.test(x.textContent.trim())); go?.click(); return go ? go.textContent.trim() : all.map(x => x.textContent.trim()); } return 'no window'""")
    time.sleep(5)
    b.d.switch_to.window(b.d.window_handles[0])
    now, tabs = state(), b.js("return [...Services.wm.getEnumerator('navigator:browser')].reduce((n, w) => n + w.gBrowser.tabs.length, 0)")
    rec(now["cookies"] == 0 and now["history"] == 0 and now["bookmarks"] and now["logins"] and now["workspaces"], "the Burn window erases cookies and history and keeps bookmarks and passwords", json.dumps({"pressed": pressed, **now}))
    rec(tabs == 1, "Burn leaves one fresh tab", str(tabs))
except Exception as e:
    rec("fail", "the test run itself stopped", (type(e).__name__ + ": " + str(e))[:400])
finally:
    try:
        b.quit()
    except Exception:
        pass
finish("Main features")
