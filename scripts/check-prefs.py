#!/usr/bin/env python3
"""Every pref name in config/painz.cfg must exist somewhere in the pinned Firefox source.
A name that does not exist does nothing and gives false comfort. Usage: check-prefs.py <source-dir>"""
import re, sys, pathlib

src = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "work/src")
cfg = pathlib.Path(__file__).resolve().parent.parent / "config" / "painz.cfg"
names = re.findall(r'(?:lockPref|defaultPref|pref)\("([^"]+)"', cfg.read_text(encoding="utf-8"))
# Painz's own prefs start with "painz." and are not in Firefox's source.
want = set(n for n in names if not n.startswith("painz."))
found = set()
exts = {".js", ".mjs", ".jsm", ".yaml", ".cpp", ".h", ".json", ".sys.mjs"}
for d in ("modules/libpref", "browser/app", "browser/components", "toolkit", "netwerk", "dom", "security", "extensions"):
    root = src / d
    if not root.exists():
        continue
    for p in root.rglob("*"):
        if p.suffix not in exts or not p.is_file() or p.stat().st_size > 3_000_000:
            continue
        try:
            text = p.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        for n in list(want - found):
            if n in text:
                found.add(n)
        if found == want:
            break
    if found == want:
        break
missing = sorted(want - found)
print(f"check-prefs: {len(found)} of {len(want)} pref names found in the source")
for n in missing:
    print(f"  MISSING: {n}")

# Policy names in config/distribution/policies.json must exist in the enterprise policy engine.
import json
pol = json.loads((cfg.parent / "distribution" / "policies.json").read_text(encoding="utf-8"))["policies"]
ptext = (src / "browser/components/enterprisepolicies/Policies.sys.mjs").read_text(encoding="utf-8", errors="ignore")
bad = [n for n in pol if not re.search(r"^  %s: \{" % re.escape(n), ptext, re.M)]
print(f"check-prefs: {len(pol) - len(bad)} of {len(pol)} policy names found in the source")
for n in bad:
    print(f"  MISSING POLICY: {n}")
sys.exit(1 if (missing or bad) else 0)
