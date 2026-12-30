#!/usr/bin/env python3
"""Puts the Painz disc in place of Mozilla's fox mascot, before the build. The fox is a Mozilla trademark and it stood on
Painz's error pages, in the site panel, on the empty passwords page and in a few more places. The file names stay, so
nothing that refers to them has to change. Every name in the list has to be found: when a Firefox update moves or renames
one, this stops the run. A fox picture that is not in the list stops it too, so a new one is seen.
Usage: python3 scripts/brand-art.py <Firefox source>      changes the source before a build
       python3 scripts/brand-art.py --draw                draws ui/branding/disc.svg again from the logo (needs Pillow)"""
import base64, io, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ART = ROOT / "ui/branding/disc.svg"
NAMES = [
    # Error pages and other pages of the toolkit
    "kit-concerned.svg", "kit-happy.svg", "kit-in-circle.svg", "error-malformed-url.svg", "no-connection.svg",
    "security-error.svg", "about-license.svg", "cpm-fox-illustration.svg",
    # The site panel
    "trustpanel-graphic-enabled.svg", "trustpanel-graphic-disabled.svg", "trustpanel-graphic-warning.svg", "fox-concern.svg",
    # Passwords, recently closed tabs, extensions, sidebar, settings
    "intro-illustration.svg", "history-empty.svg", "synced-tabs-empty.svg", "synced-tabs-error.svg",
    "extensions-panel-empty-illustration.svg", "foxy.svg", "fox-ai.svg", "tab-groups.svg",
    # Messages (Painz switches them off; the pictures go too)
    "fox-with-box-on-cloud.svg", "fox-with-checkmark.svg", "fox-with-devices.svg", "fox-with-locked-box.svg",
    "fox-with-mobile.svg", "fox-with-profiles.svg", "smiling-fox-icon.svg", "vpn-settings-get-started.svg",
]
# Account pictures (Painz has no accounts) and a tail that no page of this version shows.
LEFT = {"avatar-fox.svg", "avatar-fox-circle.svg", "fox-tail.svg"}
LOOK_IN = ["toolkit/themes/shared", "toolkit/components/satchel", "browser/themes/shared", "browser/components/controlcenter",
           "browser/components/firefoxview", "browser/components/ipprotection", "browser/components/asrouter/content"]


def picture():
    from PIL import Image  # not on the build machines, so the finished picture is in the repository

    # The real disc, small enough that the pages stay light. A copy drawn by hand looked like a different logo.
    im = Image.open(ROOT / "design/prototype/assets/logo-disc.png").convert("RGBA").resize((288, 288), Image.LANCZOS)
    out = io.BytesIO()
    im.quantize(128, method=Image.Quantize.FASTOCTREE).save(out, "PNG", optimize=True)
    data = base64.b64encode(out.getvalue()).decode()
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">'
            f'<image width="144" height="144" href="data:image/png;base64,{data}"/></svg>\n')


if __name__ == "__main__":
    if sys.argv[1] == "--draw":
        ART.write_text(picture(), encoding="utf-8")
        sys.exit()
    svg = ART.read_text(encoding="utf-8")
    src = pathlib.Path(sys.argv[1])
    found = {n: [] for n in NAMES}
    for part in ("browser", "toolkit"):
        for p in (src / part).rglob("*.svg"):
            if p.name in found:
                found[p.name].append(p)
    missing = [n for n, ps in found.items() if not ps]
    if missing:
        sys.exit("brand-art: not in this Firefox source any more: " + ", ".join(missing))
    new = sorted(p.relative_to(src).as_posix() for d in LOOK_IN for p in (src / d).rglob("*.svg")
                 if ("fox" in p.name.replace("firefox", "") or p.name.startswith("kit")) and p.name not in found and p.name not in LEFT)
    if new:
        sys.exit("brand-art: fox pictures that are not on the list: " + ", ".join(new))
    for ps in found.values():
        for p in ps:
            p.write_text(svg, encoding="utf-8")
    print(f"brand art: {sum(len(p) for p in found.values())} mascot pictures replaced, {len(svg) // 1024} KB each")
