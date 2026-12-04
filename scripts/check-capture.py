#!/usr/bin/env python3
"""The privacy gate. Reads a smoke report and fails if the idle capture shows a host that is not in config/allowed-hosts.txt.
Usage: check-capture.py <smoke-report.md>
It checks only the "Host names looked up" section, the hosts that were actually named in the capture."""
import pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
allowed = {l.strip().lower() for l in (root / "config" / "allowed-hosts.txt").read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")}
text = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8", errors="replace")
m = re.search(r"^## Host names looked up[^\n]*\n(.*?)(?=^## |\Z)", text, re.S | re.M)
if not m:
    print("check-capture: the report has no host section, so nothing was checked")
    sys.exit(2)
bad = []
seen = 0
for line in m.group(1).splitlines():
    h = re.search(r"https?://([A-Za-z0-9.-]+)", line)
    if not h:
        continue
    seen += 1
    host = h.group(1).lower()
    if not any(host == a or host.endswith("." + a) for a in allowed):
        bad.append(line.strip())
print(f"check-capture: {seen} host names in the capture, {len(bad)} not on the allowed list")
for b in bad:
    print("  NOT ALLOWED:", b)
sys.exit(1 if bad else 0)
