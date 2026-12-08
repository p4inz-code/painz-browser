#!/usr/bin/env python3
"""Every `Services.<name>` that Painz's code uses must exist in the pinned Firefox. `Services.search` was removed in ESR 153
(the search service is now a module) and the mistake showed only on a built browser. The list of names comes from Firefox's
own lint data. Usage: check-services.py <source-dir>   (default work/src)"""
import json, pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else root / "work" / "src")
data = src / "tools" / "lint" / "eslint" / "eslint-plugin-mozilla" / "lib" / "services.json"
known = set(json.loads(data.read_text(encoding="utf-8")).values())

used = {}
files = [p for p in (root / "ui").rglob("*") if p.suffix in (".mjs", ".js", ".html")] + [root / "tests" / "browser" / "run.py"]
for p in files:
    for m in re.finditer(r"Services\.([A-Za-z]+)", p.read_text(encoding="utf-8", errors="ignore")):
        used.setdefault(m.group(1), set()).add(p.relative_to(root).as_posix())

bad = sorted(k for k in used if k not in known)
print(f"check-services: {len(used)} Services properties used, {len(used) - len(bad)} exist in this Firefox")
for k in bad:
    print(f"  NOT FOUND: Services.{k}   used in {', '.join(sorted(used[k]))}")
sys.exit(1 if bad else 0)
