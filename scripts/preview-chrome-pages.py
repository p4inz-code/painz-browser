#!/usr/bin/env python3
"""Builds the Painz browser pages (start, burn, shield, settings) into design/prototype/_live/ with a small stand-in for the
browser's privileged objects, so they can be looked at in an ordinary browser tab. The stand-in does nothing real.
Usage: python scripts/preview-chrome-pages.py   then open http://localhost:5173/_live/start.html (python design/serve.py)."""
import pathlib, subprocess, sys

root = pathlib.Path(__file__).resolve().parent.parent
out = root / "design" / "prototype" / "_live"
out.mkdir(parents=True, exist_ok=True)
import os
subprocess.run([sys.executable, str(root / "scripts" / "make-setup-page.py"), str(out)], check=True, capture_output=True, env={**os.environ, "PAINZ_NO_JAR": "1"})

MOCK = r"""
const MOCK_LV = {standard:null, strict:'+AllTargets,-CSSPrefersColorScheme', torlevel:'+AllTargets'};
window.Cc = {}; window.Ci = {};
window.ChromeUtils = { importESModule: () => ({
  PainzBurn:{run:async()=>({cleared:['history'],failed:[]})}, BURN_DEFAULT:['tabs','history','cookies','cache'],
  LEVELS: MOCK_LV, PainzShield:{getLevel:()=>'strict', setLevel(){}, LEVELS: MOCK_LV},
  AddonManager:{getAddonsByTypes:async()=>[{id:'painz-painz@themes.p4inz.org',isActive:true}], getAddonByID:async()=>({enable:async()=>{}})},
  PainzSetup:{}, AboutNewTab:{},
}) };
window.Services = { prefs:{getBoolPref:(k,d)=>d,setBoolPref(){},getStringPref:(k,d)=>d,setStringPref(){}}, appinfo:{version:'153.8.0'},
  search:{init:async()=>{}, getDefault:async()=>({getSubmission:q=>({uri:{spec:'about:blank'}})})} };
window.gBrowser = {currentURI:{scheme:'https', host:'example.org'}, reload(){}};
"""
(out / "mock.js").write_text(MOCK, encoding="utf-8")
for name in ("start.html", "burn.html", "shield.html", "settings.html"):
    p = out / name
    t = p.read_text(encoding="utf-8")
    t = t.replace('<script src="shim.js"></script>', '<script src="mock.js"></script><script src="shim.js"></script>', 1)
    p.write_text(t, encoding="utf-8")
print("preview pages in", out)
