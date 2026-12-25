"""Real screenshots of a Painz build, for the README and the website.

Usage: shots.py <app-dir> <geckodriver> <out-dir>   (run under Xvfb at 1440x900, see .github/workflows/screenshots.yml)

Every picture is the whole screen of a real build, captured with ImageMagick, so the browser's own interface is in it and
not only the page. The display has no window manager, so there is no window frame and no caption buttons in these
pictures. Nothing here is drawn or edited afterwards.
"""
import json, os, pathlib, subprocess, sys, time

from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service

app = pathlib.Path(sys.argv[1]); gd = sys.argv[2]; out = pathlib.Path(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)
made = []


def shot(name, wait=3):
    time.sleep(wait)
    # Firefox stripes the address bar and shows a robot while a test driver controls it. People never see that, so it
    # is hidden for the picture. Nothing else about the window is changed.
    try:
        chrome("for (const w of Services.wm.getEnumerator(null)) { w.document.documentElement.removeAttribute('remotecontrol'); }")
    except Exception:
        pass
    path = out / f"{name}.png"
    r = subprocess.run(["import", "-display", os.environ["DISPLAY"], "-window", "root", str(path)], capture_output=True, text=True)
    made.append({"name": name, "ok": r.returncode == 0 and path.exists(), "err": r.stderr.strip()[:200]})
    print(name, "ok" if made[-1]["ok"] else "failed: " + made[-1]["err"])


opts = Options()
opts.binary_location = next((str(app / n) for n in ("painz", "firefox") if (app / n).exists()), str(app / "firefox"))
opts.add_argument("--no-remote")
opts.set_preference("extensions.installDistroAddons", True)  # drivers turn this off; Painz bundles uBlock Origin this way
opts.set_preference("painz.tor.enabled", True)                # so the Tor buttons exist from the first window
drv = webdriver.Firefox(options=opts, service=Service(gd, service_args=["--allow-system-access"]))
drv.set_page_load_timeout(60)


def chrome(js):
    drv.set_context("chrome")
    try:
        return drv.execute_script(js)
    finally:
        drv.set_context("content")


WIN = "const win = Services.wm.getMostRecentWindow('navigator:browser'); "
FIT = "win.moveTo(0, 0); win.resizeTo(1440, 900); "
try:
    chrome(WIN + FIT)
    # 1. The first-run page, as a new profile shows it.
    shot("first-run", wait=6)

    # 2. The start page with vertical tabs and two real sites open beside it.
    chrome(WIN + """
      Services.prefs.setBoolPref('sidebar.revamp', true);
      Services.prefs.setBoolPref('sidebar.verticalTabs', true);
      Services.prefs.setBoolPref('painz.firstrun.done', true);
      const blank = [...win.gBrowser.tabs].filter(t => t.linkedBrowser.currentURI.spec.includes('flow=first') || t.linkedBrowser.currentURI.spec === 'about:blank');
      win.gBrowser.addTrustedTab('https://en.wikipedia.org/wiki/Web_browser');
      win.gBrowser.addTrustedTab('https://duckduckgo.com/');
      win.gBrowser.selectedTab = win.gBrowser.addTrustedTab('chrome://browser/content/painz/start.html');
      for (const t of blank) win.gBrowser.removeTab(t);
    """)
    shot("start", wait=8)

    # 3. Painz's own settings page.
    chrome(WIN + "win.gBrowser.selectedTab = win.gBrowser.addTrustedTab('chrome://browser/content/painz/settings.html');")
    shot("settings", wait=4)

    # 4. A real website in the light Bone palette.
    chrome("const {PainzTheme} = ChromeUtils.importESModule('resource:///modules/painz/PainzTheme.sys.mjs'); PainzTheme.set({preset: 'paper'});")
    chrome(WIN + "win.gBrowser.selectedTab = win.gBrowser.tabs.find(t => t.linkedBrowser.currentURI.spec.includes('wikipedia'));")
    shot("site-light", wait=5)
    chrome("const {PainzTheme} = ChromeUtils.importESModule('resource:///modules/painz/PainzTheme.sys.mjs'); PainzTheme.set({preset: 'painz'});")

    # 5. The Burn dialog, over the browser.
    chrome(WIN + "const {PainzBurn} = ChromeUtils.importESModule('resource:///modules/painz/PainzBurn.sys.mjs'); const d = PainzBurn.openDialog(win); d.addEventListener('load', () => d.moveTo(460, 190), {once: true});")
    shot("burn", wait=4)
    chrome("for (const w of Services.wm.getEnumerator(null)) { if (w.location && String(w.location).includes('burn.html')) w.close(); }")

    # 6. A Tor window with this site's circuit open. Tor can take a few minutes to start, so the result is polled.
    chrome(WIN + """
      const {PainzTor} = ChromeUtils.importESModule('resource:///modules/painz/PainzTor.sys.mjs');
      win.__painzShotTor = null;
      PainzTor.openWindow(win).then(r => { win.__painzShotTor = r || {ok: false}; }, e => { win.__painzShotTor = {ok: false, message: String(e)}; });
    """)
    res = None
    for _ in range(48):
        res = chrome("for (const w of Services.wm.getEnumerator('navigator:browser')) { if (w.__painzShotTor) return w.__painzShotTor; } return null")
        if res is not None:
            break
        time.sleep(5)
    if res and res.get("ok"):
        chrome(WIN + FIT + "win.gBrowser.selectedBrowser.loadURI(Services.io.newURI('https://www.torproject.org/'), {triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal()});")
        time.sleep(15)
        chrome(WIN + "const b = win.document.getElementById('painz-tor-circuit-button'); if (b) b.doCommand();")
        shot("tor", wait=6)
    else:
        made.append({"name": "tor", "ok": False, "err": json.dumps(res)[:200]})
        print("tor failed:", res)
finally:
    # The browser's own error log for Painz's pages, so an empty page explains itself.
    try:
        errs = chrome("""
          return Services.console.getMessageArray()
            .filter(m => m instanceof Ci.nsIScriptError && (String(m.sourceName).includes('painz') || /painz|setup\\.html|settings\\.html|burn\\.html/.test(m.errorMessage)))
            .map(m => `${m.flags & 1 ? 'warn' : 'error'} ${m.category} ${String(m.sourceName).split('/').pop()}:${m.lineNumber} ${m.errorMessage}`.slice(0, 300))
            .slice(-40);
        """)
    except Exception as e:
        errs = ["could not read the console: " + str(e)[:150]]
    made.append({"name": "console", "errors": errs})
    print("console errors:", json.dumps(errs, indent=1))
    (out / "shots.json").write_text(json.dumps(made, indent=1), encoding="utf-8")
    try:
        drv.quit()
    except Exception:
        pass
