#!/usr/bin/env python3
"""Builds the Painz browser pages and checks that their scripts parse together (no duplicate names between the page, shim.js,
widgets.js and the live adapter). Two such clashes were found by looking at the pages by eye; this finds them without eyes.
Usage: python scripts/check-live-pages.py"""
import os, pathlib, re, subprocess, sys, tempfile

root = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(tempfile.mkdtemp()) / "content"
subprocess.run([sys.executable, str(root / "scripts" / "make-setup-page.py"), str(out)], check=True, capture_output=True, env={**os.environ, "PAINZ_NO_JAR": "1"})
bad = 0
for page in sorted(out.glob("*.html")):
    html = page.read_text(encoding="utf-8")
    srcs = re.findall(r'<script src="([^"]+)"></script>', html)
    parts = [(out / s).read_text(encoding="utf-8") for s in srcs if (out / s).exists() and s != "mock.js"]
    parts += [s for s in re.findall(r"<script>(.*?)</script>", html, re.S)]
    if not parts:
        continue
    f = pathlib.Path(tempfile.mkdtemp()) / "all.js"
    f.write_text("\n;\n".join(parts), encoding="utf-8")
    r = subprocess.run(["node", "--check", str(f)], capture_output=True, text=True)
    print(f"{page.name}: {'ok' if r.returncode == 0 else 'FAILED'}")
    if r.returncode:
        bad += 1
        print(r.stderr[:500])
sys.exit(1 if bad else 0)
