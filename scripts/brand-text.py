#!/usr/bin/env python3
"""Puts the right product name into the few Firefox texts that do not take it from the branding files, before the build.
Every change is one exact text that has to be there: when a Firefox update rewords it, this stops the run.
Usage: python3 scripts/brand-text.py <Firefox source>"""
import pathlib, sys

src = pathlib.Path(sys.argv[1])
BRANDS = "toolkit/locales/en-US/toolkit/branding/brandings.ftl"
CERT_OLD = "is backed by the non-profit Mozilla, which administers a completely open certificate authority (CA) store."
CERT_NEW = "uses the certificate authority (CA) store of the non-profit Mozilla, which is completely open."
# (file, old text, new text)
CHANGES = [
    # Parts of the browser itself. Firefox Relay, Monitor, VPN and the like are Mozilla's own products and keep their names.
    (BRANDS, "-screenshots-brand-name = Firefox Screenshots", "-screenshots-brand-name = Screenshots"),
    (BRANDS, "-translations-brand-name = Firefox Translations", "-translations-brand-name = Translations"),
    (BRANDS, "-firefox-suggest-brand-name = Firefox Suggest", "-firefox-suggest-brand-name = Address bar suggestions"),
    (BRANDS, "-firefox-home-brand-name = Firefox Home", "-firefox-home-brand-name = Start page"),
    (BRANDS, "-firefoxview-brand-name = Firefox View", "-firefoxview-brand-name = Recent browsing"),
    (BRANDS, "-firefoxlabs-brand-name = Firefox Labs", "-firefoxlabs-brand-name = Experiments"),
    # Painz has no account and no sync: what is left of this settings page is the default browser and the import.
    ("browser/locales/en-US/browser/preferences/preferences.ftl", "pane-account-sync-title2 = Account and sync\n    .title = Account and sync", "pane-account-sync-title2 = Default browser and import\n    .title = Default browser and import"),
    ("browser/locales/en-US/browser/preferences/preferences.ftl", "    .message = Psst, { -brand-short-name } isn’t your default.", "    .message = { -brand-short-name } is not your default browser."),
    # Painz uses Mozilla's certificate store and is not backed by Mozilla, so the warning page must not say so.
    ("toolkit/locales/en-US/toolkit/neterror/certError.ftl", CERT_OLD, CERT_NEW),
    ("security/manager/locales/en-US/chrome/pipnss/pipnss.properties", CERT_OLD, CERT_NEW),
]
for name, old, new in CHANGES:
    p = src / name
    t = p.read_text(encoding="utf-8")
    if t.count(old) != 1:
        sys.exit(f"brand-text: {name} no longer has this text once: {old}")
    p.write_text(t.replace(old, new), encoding="utf-8")
# The error pages: here every "Firefox" is the name of this browser.
for name in ("browser/locales/en-US/chrome/overrides/appstrings.properties", "dom/locales/en-US/chrome/appstrings.properties"):
    p = src / name
    t = p.read_text(encoding="utf-8")
    body = "\n".join(x if x.startswith("#") else x.replace("Firefox", "Painz") for x in t.split("\n"))
    if body == t:
        sys.exit(f"brand-text: {name} no longer names Firefox")
    p.write_text(body, encoding="utf-8")
print(f"brand text: {len(CHANGES)} names and 2 error page files changed")
