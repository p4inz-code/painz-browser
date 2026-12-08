#!/usr/bin/env python3
"""Every module URL that Painz's own code loads must be one that Firefox itself loads, in the pinned source.
Module locations move between releases (CustomizableUI moved to moz-src:/// in ESR 153 and the old URL failed only at run
time, on a built browser). Usage: check-imports.py <source-dir>   (default work/src)"""
import pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else root / "work" / "src")
URL = re.compile(r"""((?:resource|moz-src)://[^"'`\s)]*?\.(?:sys\.mjs|mjs|jsm))""")

# 1. every module URL Firefox's own code loads
known = set()
for d in ("browser", "toolkit", "dom", "services", "security", "netwerk", "devtools"):
    base = src / d
    if not base.exists():
        continue
    for p in base.rglob("*"):
        if p.suffix not in (".js", ".mjs", ".jsm") or not p.is_file() or p.stat().st_size > 2_000_000:
            continue
        try:
            text = p.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        known.update(URL.findall(text))

# 2. the URLs Painz loads
mine = {}
for p in list((root / "ui").rglob("*.mjs")) + list((root / "ui").rglob("*.js")) + list((root / "ui").rglob("*.html")):
    for u in URL.findall(p.read_text(encoding="utf-8", errors="ignore")):
        mine.setdefault(u, []).append(p.relative_to(root).as_posix())

# Painz's own modules are installed under resource:///modules/painz/ by ui/painz/moz.build.
own = {f"resource:///modules/painz/{p.name}" for p in (root / "ui" / "painz").glob("*.sys.mjs")}
bad = sorted(u for u in mine if u not in known and u not in own)
print(f"check-imports: {len(mine)} module URLs in Painz code, {len(mine) - len(bad)} found in the Firefox source or installed by Painz")
for u in bad:
    print(f"  NOT FOUND: {u}   used in {', '.join(sorted(set(mine[u])))}")
sys.exit(1 if bad else 0)
