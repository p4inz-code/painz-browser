#!/usr/bin/env python3
"""Builds the live setup page for the browser from the design prototype.
Usage: make-setup-page.py <dest-dir>   (overlay-ui.sh passes <src>/browser/components/painz/content)

The prototype (design/prototype/setup.html) stays the single design. This script copies it and makes the edits that turn
a demo into the real window: no demo tabs, no "Example" labels, no hard-coded results, and a hook to ui/painz/live/setup-live.js.
Every replacement must match exactly once. If the prototype changes and one stops matching, the build stops."""
import pathlib, re, shutil, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PROTO = ROOT / "design" / "prototype"
dest = pathlib.Path(sys.argv[1])
dest.mkdir(parents=True, exist_ok=True)

h = (PROTO / "setup.html").read_text(encoding="utf-8")

def sub(old, new, regex=False):
    global h
    n = len(re.findall(old, h, re.S)) if regex else h.count(old)
    if n != 1:
        sys.exit(f"make-setup-page: expected one match, found {n} for: {old[:70]}")
    h = re.sub(old, lambda m: new, h, flags=re.S) if regex else h.replace(old, new)

# 1. The demo navigation and its caption are not part of the real window.
sub(r'<div class="top" role="group".*?</div>\n<p class="hint">.*?</p>\n', '', regex=True)
# 2. No example labels, and no preset sizes or drives.
sub("const EG='<span class=\"eg\">Example</span>';", "const EG='';")
sub(r"const NEED=410, FREE=\{[^}]*\};", "let NEED=410; const FREE={};", regex=True)
# 3. Results on the welcome screen come from the checks that ran.
sub("row(0,'Your version of Windows','Supported')", "row(0,'Your version of Windows',LIVE.os)")
sub("row(1,'Free space for the install','D: has enough')", "row(1,'Free space for the install',LIVE.space)")
sub("row(2,'The setup files','All match their SHA-256')", "row(2,'The setup files',LIVE.files)")
# 4. Versions come from the running build.
h = h.replace("'Version 0.1.0 (pre-release)'", "'Version '+LIVE.version")
h = h.replace("win('Setup 0.1.0'", "win('Setup '+LIVE.vshort")
h = h.replace("<span>0.1.0 (pre-release)</span>", "<span>${LIVE.version}</span>")
h = h.replace("Painz 0.1.0 is installed", "Painz ${LIVE.vshort} is installed")
# 4b. The update screens: real versions, and only what the live setup does (it checks the new files, copies them beside
#     the old ones, swaps, and puts the old ones back if the swap fails; Painz must be closed first).
sub("head('Update','Painz 0.1.1 is ready','You have 0.1.0. The update was checked against its published SHA-256 before it was kept.',true)",
    "head('Update','Painz '+LIVE.vshort+' is ready','You have '+LIVE.installed+'. Every file of the new version is checked against its published SHA-256 before anything is replaced.',true)")
sub("<div class=\"row\"><span>Installed</span><span>0.1.0</span></div><div class=\"row\"><span>New</span><span>0.1.1</span></div><div class=\"row\"><span>Firefox base</span><span>ESR 153.8.1</span></div>",
    "<div class=\"row\"><span>Installed</span><span>${esc(LIVE.installed)}</span></div><div class=\"row\"><span>New</span><span>${esc(LIVE.vshort)}</span></div><div class=\"row\"><span>Firefox base</span><span>${esc(LIVE.base)}</span></div>")
sub("<p class=\"sub\">Your tabs, bookmarks and settings are kept. If anything goes wrong, the old version comes back.</p>",
    "<p class=\"sub\">Close Painz first. Your profile is not touched, so bookmarks, passwords and settings stay. If the swap fails, the old version is put back.</p>")
sub("Update and restart</button>", "Update</button>")
sub("head('Updating','Swapping the files','Painz closes, swaps the files and opens again.')",
    "head('Updating','Swapping the files','The new version is copied beside the old one and checked, then the two are swapped.')")
sub("<h1>Painz 0.1.1 is installed</h1><p class=\"sub\">Your tabs, bookmarks and settings are exactly as you left them.</p>",
    "<h1>Painz ${esc(LIVE.vshort)} is installed</h1><p class=\"sub\">Your bookmarks, passwords and settings are as you left them.</p>")
# 5. Paths in the uninstall list use the real folder.
h = h.replace("'D:\\\\Programs\\\\Painz\\\\  (the program and its files)','D:\\\\Programs\\\\Painz\\\\uninstall  (this setup)'", "KEYS.path+'  (the program and its files)'")
# 6. The receipt shows what the uninstall looked at, and only that.
sub("<div class=\"row\"><span>Program folder</span><span>Gone</span></div>", "<div class=\"row\"><span>Program folder</span><span>${LIVE.res('dir')}</span></div>")
sub("<div class=\"row\"><span>Shortcuts</span><span>Gone</span></div>", "<div class=\"row\"><span>Shortcuts</span><span>${LIVE.res('lnk')}</span></div>")
sub("<div class=\"row\"><span>Registry (current user)</span><span>None left</span></div>", "<div class=\"row\"><span>Registry (current user)</span><span>${LIVE.res('reg')}</span></div>")
sub("<div class=\"row\"><span>Cache and temp</span><span>Gone</span></div>", "<div class=\"row\"><span>Cache and temp</span><span>${LIVE.res('tmp')}</span></div>")
# 7. Start the real engine instead of the demo.
sub("window.renderAll=()=>$$('[data-logo]').forEach(e=>e.innerHTML=logoSVG(true)); render(); startWelcome();",
    "window.renderAll=()=>$$('[data-logo]').forEach(e=>e.innerHTML=logoSVG(true)); bootLive();")
sub(r'<script src="shim.js\?v=\d+"></script><script src="widgets.js\?v=\d+"></script>',
    '<script src="shim.js"></script><script src="widgets.js"></script><script src="setup-live.js"></script>', regex=True)
h = h.replace('assets/fonts/', 'fonts/').replace('assets/', '')
h = re.sub(r'\?v=\d+', '', h)
(dest / "setup.html").write_text(h, encoding="utf-8", newline="\n")

# The receipt helper lives with the live script, next to LIVE.
live = (ROOT / "ui/painz/live/setup-live.js").read_text(encoding="utf-8")
live += '''
LIVE.res = kind => {
  const r = LIVE.result; if (!r || !r.looked) return 'Not checked';
  const left = r.left || [];
  const has = f => left.some(f);
  if (kind === 'dir') return has(p => p === r.dest || p.startsWith(r.dest)) ? 'Goes on restart' : 'Gone';
  if (kind === 'lnk') return has(p => /\\.lnk$/i.test(p)) ? 'Not removed' : 'Gone';
  if (kind === 'reg') return has(p => p.startsWith('HKCU')) ? 'Still there' : 'None left';
  return has(p => /Painz|painz-setup/.test(p) && !p.startsWith(r.dest)) ? 'Not removed' : 'Gone';
};
'''
(dest / "setup-live.js").write_text(live, encoding="utf-8", newline="\n")

for name in ("styles.css", "shim.js", "widgets.js"):
    t = (PROTO / name).read_text(encoding="utf-8")
    t = t.replace("assets/fonts/", "fonts/").replace("assets/", "")
    (dest / name).write_text(t, encoding="utf-8", newline="\n")
(dest / "fonts").mkdir(exist_ok=True)
for f in (PROTO / "assets" / "fonts").glob("*.woff2"):
    shutil.copy(f, dest / "fonts" / f.name)
for name in ("setup-art.gif", "setup-art.png", "favicon.png", "logo-disc.png"):
    shutil.copy(PROTO / "assets" / name, dest / name)
# The search engines' own logos, shown where an engine is chosen.
(dest / "engines").mkdir(exist_ok=True)
for f in (PROTO / "assets" / "engines").iterdir():
    if f.suffix in (".svg", ".ico"):
        shutil.copy(f, dest / "engines" / f.name)
# The local start page (new tab), from ui/painz/start/.
for f in (ROOT / "ui" / "painz" / "start").glob("*"):
    shutil.copy(f, dest / f.name)

# Firefox applies a baseline policy to every chrome: page (security.chrome_baseline_csp.enabled, on by default since the
# 153 line): "script-src chrome: resource: moz-src:". It blocks inline <script> blocks and inline event handlers, so each
# page's inline script is moved into its own file next to it, in the same place and order. Nothing is switched off.
SCRIPT_RE = re.compile(r"<script(?![^>]*\bsrc=)([^>]*)>(.*?)</script>", re.S)
for page in sorted(dest.glob("*.html")):
    text = page.read_text(encoding="utf-8")
    count = 0

    def lift(m, page=page):
        global count
        count += 1
        name = f"{page.stem}-page{'' if count == 1 else count}.js"
        (dest / name).write_text(m.group(2).strip("\n") + "\n", encoding="utf-8", newline="\n")
        return f'<script src="{name}"{m.group(1)}></script>'

    text = SCRIPT_RE.sub(lift, text)
    if SCRIPT_RE.search(text) or re.search(r"\son[a-z]+\s*=\s*[\"']", text) or "javascript:" in text:
        sys.exit(f"make-setup-page: {page.name} still has inline script, an inline handler or a javascript: link")
    # chrome-html.js runs before every other script on the page (see the file it writes, below).
    first = text.find("<script")
    if first < 0:
        sys.exit(f"make-setup-page: {page.name} has no script, so chrome-html.js has nowhere to go")
    text = text[:first] + '<script src="chrome-html.js"></script>' + text[first:]
    page.write_text(text, encoding="utf-8", newline="\n")

# Firefox also cleans HTML that a privileged page sets through innerHTML, and that cleaning drops form controls (buttons,
# inputs), so every Painz control would vanish. Painz pages write only their own templates, with outside text passed
# through esc(), and the baseline policy above stops any inline script or handler from running. So on these pages
# innerHTML parses through setHTMLUnsafe, which reads the same HTML without that cleaning. Only the built browser pages
# get this file; the design prototype on the web does not.
(dest / "chrome-html.js").write_text("""'use strict';
/* Written by scripts/make-setup-page.py. On Painz's chrome: pages, innerHTML uses setHTMLUnsafe, because Firefox's
   cleaning of privileged HTML drops buttons and inputs. Scripts and inline handlers still can not run: the chrome:
   baseline policy blocks them. Outside text is escaped by the pages before it is written. */
(() => {
  const d = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  if (!d || typeof Element.prototype.setHTMLUnsafe !== 'function') return;
  Object.defineProperty(Element.prototype, 'innerHTML', {
    configurable: true, enumerable: d.enumerable, get: d.get,
    set(v) { this.setHTMLUnsafe(String(v)); },
  });
})();
""", encoding="utf-8", newline="\n")

# Built-in themes, generated from the design's palettes into content/builtin-themes/ (the browser maps them to
# resource://builtin-themes/).
import subprocess
subprocess.run([sys.executable, str(ROOT / "scripts" / "make-themes.py"), str(dest)], check=True)

# jar.mn: every file above, registered under chrome://browser/content/painz/ (the browser's own package).
files = sorted(p.relative_to(dest).as_posix() for p in dest.rglob("*") if p.is_file())
NL = chr(10)
jar = "# Generated by scripts/make-setup-page.py. Do not edit." + NL + NL + "browser.jar:" + NL
for f in files:
    target = f[len("builtin-themes/"):] if f.startswith("builtin-themes/") else None
    if target is not None:
        jar += "        content/builtin-themes/" + target.ljust(40) + " (content/" + f + ")" + NL
    else:
        jar += "        content/browser/painz/" + f.ljust(40) + " (content/" + f + ")" + NL
import os
if not os.environ.get("PAINZ_NO_JAR"):
    (dest.parent / "jar.mn").write_text(jar, encoding="utf-8", newline=NL)
print(f"setup page written to {dest} ({len(files)} files)")
