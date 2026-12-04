#!/usr/bin/env python3
"""Builds Painz's built-in browser themes from the prototype's palettes (PRESETS in design/prototype/app.js).
Usage: make-themes.py <dest-dir>   -> <dest>/builtin-themes/<id>/manifest.json and icon.svg
Called by scripts/make-setup-page.py's sibling step in overlay-ui.sh. The theme ids are listed in ui/painz/PainzThemes.sys.mjs."""
import json, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
dest = pathlib.Path(sys.argv[1])
app = (ROOT / "design/prototype/app.js").read_text(encoding="utf-8")
block = app[app.index("const PRESETS = ") + len("const PRESETS = "):]
block = block[: block.index("};") + 1]
presets = json.loads(subprocess.run(["node", "-e", f"process.stdout.write(JSON.stringify({block}))"], capture_output=True, text=True, check=True).stdout)

BASE = {
    "dark": dict(bg="#06040d", surface="#0d0a18", surface2="#150f26", surface3="#1f1738", text="#ece8fa", dim="#a59fc0", line="#2a2145", bstrong="#7a6fa6", ink="#0a0418"),
    "light": dict(bg="#e4dfee", surface="#f7f5fb", surface2="#ece8f4", surface3="#ded8ec", text="#150f26", dim="#55496f", line="#cbc3df", bstrong="#7466a0", ink="#ffffff"),
    "hc": dict(bg="#000000", surface="#000000", surface2="#000000", surface3="#1a1a1a", text="#ffffff", dim="#e8e8e8", line="#ffffff", bstrong="#ffffff", ink="#000000"),
}

def theme(key, p):
    pal = dict(BASE[p["theme"]])
    pal.update(p.get("pal", {}))
    a = p["accent"]
    # text on the accent colour: black on light accents, near-white on dark ones
    ink = "#0a0418" if p["theme"] != "light" else "#ffffff"
    if key == "contrast": ink = "#000000"
    scheme = "light" if p["theme"] == "light" else "dark"
    colors = {
        "frame": pal["bg"], "frame_inactive": pal["bg"],
        "toolbar": pal["surface"], "toolbar_text": pal["text"],
        "toolbar_field": pal["surface2"], "toolbar_field_text": pal["text"], "toolbar_field_border": pal["bstrong"],
        "toolbar_field_focus": pal["surface2"], "toolbar_field_text_focus": pal["text"], "toolbar_field_border_focus": a,
        "toolbar_field_highlight": a, "toolbar_field_highlight_text": ink,
        "toolbar_top_separator": pal["line"], "toolbar_bottom_separator": pal["line"], "toolbar_vertical_separator": pal["line"],
        "tab_text": pal["text"], "tab_background_text": pal["dim"], "tab_selected": pal["surface"], "tab_line": a, "tab_loading": a,
        "bookmark_text": pal["text"],
        "button_background_hover": pal["surface3"], "button_background_active": pal["line"],
        "icons": pal["dim"], "icons_attention": a,
        "popup": pal["surface"], "popup_text": pal["text"], "popup_border": pal["bstrong"], "popup_highlight": a, "popup_highlight_text": ink,
        "sidebar": pal["surface"], "sidebar_text": pal["text"], "sidebar_border": pal["line"],
        "sidebar_highlight": a, "sidebar_highlight_text": ink,
        "ntp_background": pal["bg"], "ntp_text": pal["text"],
        "focus_outline": a,
        "input_background": pal["surface2"], "input_color": pal["text"], "input_border": pal["bstrong"],
    }
    return {
        "manifest_version": 2,
        "browser_specific_settings": {"gecko": {"id": f"painz-{key}@themes.p4inz.org"}},
        "name": f"Painz {p['name']}",
        "description": f"The {p['name']} palette from the Painz design.",
        "author": "P4inz Interactive Labs",
        "version": "1.0.0",
        "icons": {"32": "icon.svg"},
        "theme": {"colors": colors, "properties": {"color_scheme": scheme}},
    }, pal

for key, p in presets.items():
    m, pal = theme(key, p)
    d = dest / "builtin-themes" / f"painz-{key}"
    d.mkdir(parents=True, exist_ok=True)
    (d / "manifest.json").write_text(json.dumps(m, indent=2), encoding="utf-8", newline="\n")
    (d / "icon.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="{pal["bg"]}"/><path d="M4 4h14l10 10v14H4z" fill="{pal["surface"]}"/><path d="M18 4l10 10H18z" fill="{p["accent"]}"/></svg>\n',
        encoding="utf-8", newline="\n")
print("themes:", ", ".join(f"painz-{k}" for k in presets))
