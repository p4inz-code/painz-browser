#!/usr/bin/env python3
"""Builds the Painz browser pages (start, burn, shield, settings) into design/prototype/_live/ with a small stand-in for the
browser's privileged objects, so they can be looked at and used in an ordinary browser tab. Preferences are kept in the
tab's local storage. Nothing here touches a real browser profile.
Usage: python scripts/preview-chrome-pages.py   then open http://localhost:5173/_live/settings.html (python design/serve.py)."""
import os, pathlib, re, shutil, subprocess, sys

root = pathlib.Path(__file__).resolve().parent.parent
out = root / "design" / "prototype" / "_live"
out.mkdir(parents=True, exist_ok=True)
subprocess.run([sys.executable, str(root / "scripts" / "make-setup-page.py"), str(out)], check=True, capture_output=True, env={**os.environ, "PAINZ_NO_JAR": "1"})

mods = out / "modules"
mods.mkdir(exist_ok=True)
subprocess.run([sys.executable, str(root / "scripts" / "make-themes.py"), str(out / "_t"), str(mods / "PainzPresets.sys.mjs")], check=True, capture_output=True)
for name in ("PainzTheme.sys.mjs", "PainzShield.sys.mjs", "PainzPalette.sys.mjs", "PainzWorkspaces.sys.mjs"):
    shutil.copy(root / "ui" / "painz" / name, mods / name)

MOCK = """
import * as Theme from './modules/PainzTheme.sys.mjs';
import * as Shield from './modules/PainzShield.sys.mjs';
import * as Palette from './modules/PainzPalette.sys.mjs';
import * as WS from './modules/PainzWorkspaces.sys.mjs';
let localStorage;
try { localStorage = window.localStorage; localStorage.getItem('x'); }
catch (e) { const m = new Map(); localStorage = { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; }
const store = {
  get: (k, d) => { const v = localStorage.getItem('pref:' + k); return v === null ? d : v; },
  set: (k, v) => { localStorage.setItem('pref:' + k, String(v)); (obs[k] || []).forEach(f => f()); },
};
const obs = {};
window.Services = {
  prefs: {
    getBoolPref: (k, d) => { const v = store.get(k, null); return v === null ? d : v === 'true'; },
    setBoolPref: (k, v) => store.set(k, v),
    getStringPref: (k, d) => store.get(k, d),
    setStringPref: (k, v) => store.set(k, v),
    clearUserPref: k => { localStorage.removeItem('pref:' + k); (obs[k] || []).forEach(f => f()); },
    removeObserver() {},
    addObserver: (k, f) => { (obs[k] = obs[k] || []).push(typeof f === 'function' ? f : () => f.observe()); },
  },
  appinfo: { version: '153.9.0' },
  search: { init: async () => {}, getDefault: async () => ({ getSubmission: q => ({ uri: { spec: 'about:blank' } }) }) },
};
window.Cc = {}; window.Ci = {};
Services.wm = { getMostRecentWindow: () => null };
const Themes = ['painz', 'paper', 'mocha', 'gruv', 'nord', 'tokyo', 'terminal', 'contrast'];
window.ChromeUtils = { importESModule: u => {
  if (u.includes('PainzTheme')) return Theme;
  if (u.includes('PainzShield')) return Shield;
  if (u.includes('PainzWorkspaces')) return { ...WS, PainzWorkspaces: { list: () => WS.listFrom([{ userContextId: 1, name: 'Work', color: 'blue' }, { userContextId: 2, name: 'Shopping', color: 'orange' }]), create() {}, remove() {}, openTab() {} } };
  if (u.includes('PainzPalette')) return { ...Palette, PainzPalette: { commands: () => Palette.commandList({ tor: true }), run: async () => {} } };
  return { PainzBurn: { run: async () => ({ cleared: ['history'], failed: [] }) }, BURN_DEFAULT: ['tabs', 'history', 'cookies', 'cache'],
           AddonManager: { getAddonsByTypes: async () => [], getAddonByID: async () => ({ enable: async () => {} }) }, PainzSetup: {}, AboutNewTab: {}, SearchService: { init: async () => {}, getDefault: async () => ({ getSubmission: q => ({ uri: { spec: 'about:blank' } }) }) },
           PainzUpdate: { state: { status: 'idle' }, platform: () => 'win', currentVersion: () => '0.1.0-beta.1', channel: () => 'beta', subscribe: () => () => {}, check() {} }, RELEASES_PAGE: '' };
} };
window.gBrowser = { currentURI: { scheme: 'https', host: 'example.org' }, reload() {} };
window.__mockReady = true;
"""
(out / "mock.js").write_text(MOCK, encoding="utf-8")

for name in ("start.html", "burn.html", "shield.html", "settings.html", "palette.html", "workspaces.html"):
    p = out / name
    t = p.read_text(encoding="utf-8")
    # The mock is a module, so the page's own inline script becomes a module too and runs after it, in order.
    t = t.replace('<script src="shim.js"></script>', '<script type="module" src="mock.js"></script><script src="shim.js"></script>', 1)
    # The page's own script is a file of its own (make-setup-page.py lifts it out), so it is that tag which becomes a module.
    t, n = re.subn(r'<script src="(%s-page\d*\.js)"' % p.stem, r'<script type="module" src="\1"', t)
    if not n:
        sys.exit(f"preview-chrome-pages: {name} has no page script to run")
    p.write_text(t, encoding="utf-8")
# The setup page keeps its scripts classic (they share names across files), so it gets a plain stand-in, enough to show the
# first-run flow: setup.html?flow=first
sp = out / "setup.html"
st = sp.read_text(encoding="utf-8")
stub = "<script>window.Cc={};window.Ci={};window.ChromeUtils={importESModule:()=>({PainzSetup:{defaultDest:'C:/Users/you/AppData/Local/Programs/Painz'},LEVELS:{standard:null,strict:'+AllTargets',torlevel:'+AllTargets'},PRESETS:{},PainzTheme:{applyToPage(){},set(){}},PainzFirstRun:{importFrom(){}}})};window.Services={prefs:{getStringPref:(k,d)=>d,setStringPref(){},setBoolPref(){},savePrefFile(){}},appinfo:{version:'153.8.0'},search:{init:async()=>{},getEngineByName:()=>null}};window.minimize=()=>{};</script>"
st = st.replace('<script src="shim.js"></script>', stub + '<script src="shim.js"></script>', 1)
sp.write_text(st, encoding="utf-8")
print("preview pages in", out)
