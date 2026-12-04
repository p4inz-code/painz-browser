#!/usr/bin/env python3
"""Writes the release notes for a pre-release from facts, never from memory (milestone 4.7).
Usage: make-release-notes.py <version> <smoke-report.md> [lifecycle-report.txt] > notes.md

It copies in what the smoke run measured (the hosts an idle build contacted and for how long) and what the lifecycle test
found, and it states plainly when a report is missing. It never claims a result that was not given to it."""
import pathlib, re, sys

version = sys.argv[1]
smoke_path = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
life_path = pathlib.Path(sys.argv[3]) if len(sys.argv) > 3 else None


def section(text, title):
    m = re.search(r"^## " + re.escape(title) + r"[^\n]*\n(.*?)(?=^## |\Z)", text, re.S | re.M)
    return m.group(1).strip() if m else ""


out = [f"# Painz Browser {version} (pre-release)", ""]
out += [
    "This is a pre-release for people who can report problems. It is not code signed, so Windows SmartScreen will warn when you run the setup. Check the SHA-256 listed with each file before you run it.",
    "",
    "## What it does not do yet",
    "",
    "- It has no malicious-site protection (Safe Browsing is off) and no automatic updates. To update, download the new setup and keep your data.",
    "- It does not make you anonymous. For that, use Tor Browser.",
    "- It does not play encrypted media (Widevine is off).",
    "- It is not code signed.",
    "",
]

if smoke_path and smoke_path.exists():
    t = smoke_path.read_text(encoding="utf-8", errors="replace")
    idle = section(t, "Idle seconds") or "not recorded"
    hosts = section(t, "Host names looked up") or "none recorded"
    addons = section(t, "Add-ons the profile installed")
    out += [
        "## What was measured",
        "",
        f"A fresh profile was left idle for {idle} seconds and the requests were captured. This is a short capture, not the ten minute capture the wording table asks for, so it is not a claim of zero telemetry.",
        "",
        "Host names seen in the capture, with how many times:",
        "",
        "```",
        hosts,
        "```",
        "",
    ]
    if addons:
        out += ["Add-ons installed in that profile:", "", "```", addons, "```", ""]
else:
    out += ["## What was measured", "", "No idle capture was attached to this release, so no claim about background traffic is made.", ""]

if life_path and life_path.exists():
    out += ["## Install and uninstall test", "", "```", life_path.read_text(encoding="utf-8", errors="replace").strip(), "```", ""]
else:
    out += ["## Install and uninstall test", "", "No lifecycle report was attached to this release.", ""]

print("\n".join(out))
