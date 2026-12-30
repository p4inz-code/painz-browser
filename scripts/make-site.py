#!/usr/bin/env python3
"""Builds the website: the pages of site/pages in one shared frame, the scripts and styles of site/, and the interactive
prototype as app.html.
Usage: python scripts/make-site.py [dest] [releases.json]
  dest           where to write (default design/prototype/_site, which design/serve.py serves at /_site/index.html)
  releases.json  GitHub's own answer for the list of releases. Drafts are left out. Without it the site says that no
                 release is public, which is the truth until the owner publishes one."""
import json, pathlib, re, shutil, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE, PROTO = ROOT / "site", ROOT / "design" / "prototype"
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else PROTO / "_site"
raw = pathlib.Path(sys.argv[2]).read_text(encoding="utf-8") if len(sys.argv) > 2 else "[]"
URL = "https://p4inz-code.github.io/painz-browser/"
GH = "https://github.com/p4inz-code/painz-browser"

if out.exists():
    shutil.rmtree(out)
out.mkdir(parents=True)
for name in ("styles.css", "app.js", "motion.js", "screens.js", "shim.js", "sites.css", "sites.js", "widgets.js", "brand.html", "setup.html"):
    shutil.copy(PROTO / name, out / name)
shutil.copytree(PROTO / "assets", out / "assets")
# The prototype is app.html here, because index.html is the home page.
(out / "app.html").write_text((PROTO / "index.html").read_text(encoding="utf-8"), encoding="utf-8")
for name in ("brand.html", "setup.html"):
    t = (out / name).read_text(encoding="utf-8").replace('src="index.html?', 'src="app.html?').replace("'index.html?", "'app.html?")
    (out / name).write_text(t, encoding="utf-8")
for name in ("site.css", "site.js", "releases.js", "sha256.js", "og.png"):
    shutil.copy(SITE / name, out / name)

# The public list of releases, made by the same rules the pages use.
js = "require(process.argv[1]);let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write(JSON.stringify({releases:globalThis.PainzReleases.publicReleases(JSON.parse(s))})))"
data = subprocess.run(["node", "-e", js, str(SITE / "releases.js")], input=raw, capture_output=True, text=True, check=True).stdout
(out / "data").mkdir()
(out / "data" / "releases.json").write_text(data, encoding="utf-8")

NAV = [("features.html", "Features"), ("privacy.html", "Privacy"), ("verify.html", "Check a file"), ("help.html", "Help")]
MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>'
SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 4h8l4 4v8l-4 4H8l-4-4V8z"/><path d="M12 4v16H8l-4-4V8l4-4z" fill="currentColor"/></svg>'

def page(name, src):
    meta = dict(re.findall(r"<!-- (title|desc): (.*?) -->\n", src))
    body = re.sub(r"<!-- (?:title|desc): .*? -->\n", "", src)
    base = '<base href="/painz-browser/">' if name == "404.html" else ""
    nav = "".join(f'<a href="{h}"{" aria-current=\"page\"" if h == name else ""}>{t}</a>' for h, t in NAV)
    here = URL + ("" if name == "index.html" else name)
    return f"""<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">{base}
<title>{meta['title']}</title>
<meta name="description" content="{meta['desc']}">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'none'">
<link rel="canonical" href="{here}"><link rel="icon" type="image/png" href="assets/favicon.png">
<meta property="og:type" content="website"><meta property="og:title" content="{meta['title']}"><meta property="og:description" content="{meta['desc']}"><meta property="og:url" content="{here}"><meta property="og:image" content="{URL}og.png"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="assets/fonts/ibm-plex-sans-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="styles.css"><link rel="stylesheet" href="site.css">
<script>try{{const t=localStorage.getItem('painz-site-theme');if(t)document.documentElement.dataset.theme=t}}catch(e){{}}</script>
</head>
<body>
<a class="skip" href="#main">Skip to the page</a>
<header class="h"><div class="w"><a class="b" href="index.html"><img src="assets/logo-disc.png" width="32" height="32" alt="">Painz</a>
<nav id="menu" aria-label="Main">{nav}<a class="btn sm primary" href="download.html"{' aria-current="page"' if name == 'download.html' else ''}>Download</a></nav>
<button type="button" class="theme" aria-label="Switch between light and dark">{SUN}</button><button type="button" class="navb" aria-label="Menu" aria-expanded="false" aria-controls="menu">{MENU}</button></div></header>
<main id="main">
{body}</main>
<footer class="f"><div class="w"><div><b>Painz Browser</b><p>Free software under the GNU GPL v3, made by P4inz Interactive Labs and paid for by <a style="display:inline;text-decoration:underline" href="https://p4inz-code.github.io/donate/">donations</a>.</p><p>Not affiliated with or endorsed by Mozilla or The Tor Project. Firefox is a trademark of the Mozilla Foundation.</p></div>
<div><b>Get it</b><a href="download.html">Download</a><a href="verify.html">Check a file</a><a href="releases.html">Releases</a></div><div><b>Learn</b><a href="features.html">Features</a><a href="help.html">Help</a><a href="privacy.html">Privacy</a><a href="app.html">Prototype</a></div><div><b>Take part</b><a href="{GH}">Source on GitHub</a><a href="{GH}/issues/new/choose">Report a problem</a><a href="https://discord.gg/8UKt8s5FbW">Discord</a><a href="{GH}/security/policy">Security</a></div></div></footer>
<script src="releases.js"></script><script src="site.js"></script>
</body>
</html>
"""

names = sorted(p.name for p in (SITE / "pages").glob("*.html"))
for name in names:
    (out / name).write_text(page(name, (SITE / "pages" / name).read_text(encoding="utf-8")), encoding="utf-8")
(out / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {URL}sitemap.xml\n", encoding="utf-8")
urls = "".join(f"<url><loc>{URL}{'' if n == 'index.html' else n}</loc></url>" for n in names if n != "404.html")
(out / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n', encoding="utf-8")
(out / ".nojekyll").write_text("", encoding="utf-8")
# Every link to a page or file of this site has to exist.
missing = {f"{n}: {u}" for n in names for u in re.findall(r'(?:href|src)="(?!https?:|#|/)([^"#?]+)', (out / n).read_text(encoding="utf-8")) if not (out / u).exists()}
if missing:
    sys.exit("make-site: broken links\n  " + "\n  ".join(sorted(missing)))
print(f"site in {out}: {len(names)} pages, {len(json.loads(data)['releases'])} public release(s)")
