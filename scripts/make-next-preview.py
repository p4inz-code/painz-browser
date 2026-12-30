#!/usr/bin/env python3
"""Puts the 1.0 design preview together in design/prototype/_next/: the preview page (design/prototype/next.html), the real
theme engine, and the real Settings, first-run and Burn pages with the stand-in of preview-chrome-pages.py.
Usage: python scripts/make-next-preview.py   then python design/serve.py and open http://localhost:5173/_next/index.html"""
import pathlib, re, shutil, subprocess, sys

root = pathlib.Path(__file__).resolve().parent.parent
proto = root / "design" / "prototype"
out = proto / "_next"
subprocess.run([sys.executable, str(root / "scripts" / "preview-chrome-pages.py")], check=True, capture_output=True)
shutil.rmtree(out, ignore_errors=True)
out.mkdir()
shutil.copy(proto / "next.html", out / "index.html")
for name in ("styles.css", "shim.js", "widgets.js", "setup.html"):
    shutil.copy(proto / name, out / name)
(out / "assets" / "fonts").mkdir(parents=True)
for f in (proto / "assets" / "fonts").glob("*.woff2"):
    shutil.copy(f, out / "assets" / "fonts" / f.name)
shutil.copytree(proto / "assets" / "engines", out / "assets" / "engines", ignore=shutil.ignore_patterns("*.md"))
for name in ("logo-disc.png", "logo.png", "favicon.png", "setup-art.gif", "setup-art.png"):
    shutil.copy(proto / "assets" / name, out / "assets" / name)
# The engine as plain .js files, which every web host serves as scripts.
live = proto / "_live"
for name in ("PainzTheme", "PainzPresets"):
    t = (live / "modules" / f"{name}.sys.mjs").read_text(encoding="utf-8")
    (out / f"{name}.js").write_text(re.sub(r'"\./(\w+)\.sys\.mjs"', r'"./\1.js"', t), encoding="utf-8")
# The real pages. They are kept in their own folder with their own copies, exactly as the browser gets them.
shutil.copytree(live, out / "live", ignore=shutil.ignore_patterns("_t", "builtin-themes", "modules", "*.mjs"))
(out / "live" / "modules").mkdir()
for f in (live / "modules").glob("*.mjs"):
    t = f.read_text(encoding="utf-8")
    (out / "live" / "modules" / f.name.replace(".sys.mjs", ".js")).write_text(t.replace(".sys.mjs", ".js"), encoding="utf-8")
m = out / "live" / "mock.js"
m.write_text(m.read_text(encoding="utf-8").replace(".sys.mjs", ".js"), encoding="utf-8")
# Only the pages the preview shows, and one copy of the fonts.
for name in ("palette", "workspaces", "circuit", "shield", "start"):
    for f in (f"{name}.html", f"{name}-page.js"):
        (out / "live" / f).unlink(missing_ok=True)
shutil.rmtree(out / "live" / "fonts")
for f in [*(out / "live").glob("*.css"), *(out / "live").glob("*.html")]:
    f.write_text(re.sub(r"(?<!/)fonts/ibm", "../assets/fonts/ibm", f.read_text(encoding="utf-8")), encoding="utf-8")
print("preview in", out, f"({sum(1 for p in out.rglob('*') if p.is_file())} files)")
