#!/usr/bin/env python3
"""Puts the Painz logo in place of Mozilla's fox pictures that a person can meet in the browser, before the build: error pages,
the site information panel, recent browsing, the add-ons panel, tab groups, the sidebar and Mozilla's messages.
Every picture named here has to exist, and a fox picture that is not named here stops the run, so a Firefox update that adds,
moves or renames one is seen.
Usage: python3 scripts/brand-pictures.py <Firefox source>"""
import base64, pathlib, sys

root = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1])
png = base64.b64encode((root / "design/prototype/assets/logo-256.png").read_bytes()).decode()
LOGO = f'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 256 256"><image width="256" height="256" href="data:image/png;base64,{png}"/></svg>\n'

PICTURES = """
toolkit/themes/shared/illustrations/error-malformed-url.svg
toolkit/themes/shared/illustrations/kit-concerned.svg
toolkit/themes/shared/illustrations/kit-happy.svg
toolkit/themes/shared/illustrations/kit-in-circle.svg
toolkit/themes/shared/illustrations/no-connection.svg
toolkit/themes/shared/illustrations/security-error.svg
toolkit/components/satchel/megalist/content/icons/cpm-fox-illustration.svg
browser/themes/shared/addons/extensions-panel-empty-illustration.svg
browser/themes/shared/identity-block/trustpanel-graphic-disabled.svg
browser/themes/shared/identity-block/trustpanel-graphic-enabled.svg
browser/themes/shared/identity-block/trustpanel-graphic-warning.svg
browser/themes/shared/illustrations/tab-groups.svg
browser/themes/shared/preferences/fox-ai.svg
browser/themes/shared/sidebar/foxy.svg
browser/components/controlcenter/content/assets/fox-concern.svg
browser/components/firefoxview/content/history-empty.svg
browser/components/firefoxview/content/synced-tabs-empty.svg
browser/components/firefoxview/content/synced-tabs-error.svg
browser/components/ipprotection/assets/vpn-settings-get-started.svg
browser/components/asrouter/content/assets/fox-with-box-on-cloud.svg
browser/components/asrouter/content/assets/fox-with-checkmark.svg
browser/components/asrouter/content/assets/fox-with-devices.svg
browser/components/asrouter/content/assets/fox-with-locked-box.svg
browser/components/asrouter/content/assets/fox-with-mobile.svg
browser/components/asrouter/content/assets/fox-with-profiles.svg
browser/components/asrouter/content/assets/smiling-fox-icon.svg
""".split()
# Account pictures (Painz has no accounts) and a tail that no page of this version shows.
LEFT = {"avatar-fox.svg", "avatar-fox-circle.svg", "fox-tail.svg"}
LOOK_IN = ["toolkit/themes/shared", "toolkit/components/satchel", "browser/themes/shared", "browser/components/controlcenter",
           "browser/components/firefoxview", "browser/components/ipprotection", "browser/components/asrouter/content"]

gone = [p for p in PICTURES if not (src / p).is_file()]
if gone:
    sys.exit("brand-pictures: Firefox no longer has: " + ", ".join(gone))
new = sorted(
    f.relative_to(src).as_posix() for d in LOOK_IN for f in (src / d).rglob("*.svg")
    if ("fox" in f.name.replace("firefox", "") or f.name.startswith("kit")) and f.name not in LEFT
    and f.relative_to(src).as_posix() not in PICTURES)
if new:
    sys.exit("brand-pictures: fox pictures that are not on the list: " + ", ".join(new))
for p in PICTURES:
    (src / p).write_text(LOGO, encoding="utf-8", newline="\n")
print(f"brand pictures: {len(PICTURES)} fox pictures replaced with the Painz logo")
