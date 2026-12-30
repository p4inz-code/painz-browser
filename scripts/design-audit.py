#!/usr/bin/env python3
"""Design audit: looks for the habits that make a screen feel machine-made.

It reads the prototype (CSS, HTML, JS) and the copy in docs and posts, and reports
patterns that are common in generated interfaces. Each rule says what it found and why
it matters. Exit code 1 if any rule at level "error" fires. See docs/DESIGN_AUDIT.md.
"""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
PROTO = ROOT / "design" / "prototype"
PAGES = ROOT / "site" / "pages"
findings = []  # (level, rule, where, detail)


def add(level, rule, where, detail):
    findings.append((level, rule, where, detail))


def read(p):
    return p.read_text(encoding="utf-8", errors="replace")


css_files = [PROTO / "styles.css", ROOT / "site" / "site.css"]
html_files = sorted(PROTO.glob("*.html")) + sorted(PAGES.glob("*.html"))
js_files = sorted(PROTO.glob("*.js")) + sorted((ROOT / "site").glob("*.js"))
all_css = "\n".join(read(f) for f in css_files)
# inline <style> blocks in pages count as CSS too
inline = {}
for f in html_files:
    t = read(f)
    inline[f.name] = "\n".join(re.findall(r"<style[^>]*>(.*?)</style>", t, re.S))
all_css += "\n" + "\n".join(inline.values())
label = lambda f: f"site/{f.name}" if f.parent == PAGES else f.name
all_html = {label(f): read(f) for f in html_files}
all_js = {f.name: read(f) for f in js_files}


def body_text(html):
    html = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", html, flags=re.S)
    return re.sub(r"<[^>]+>", " ", html)


# 1. Decoration that reads as generated -------------------------------------------------
if re.search(r"background-clip\s*:\s*text|-webkit-background-clip\s*:\s*text", all_css):
    add("error", "gradient-text", "css", "Gradient text. It is the most recognisable generated-site habit.")
n = len(re.findall(r"backdrop-filter", all_css))
if n:
    add("error", "glass", "css", f"{n} backdrop-filter use(s). Frosted glass panels are a template look.")
glow = re.findall(r"(?:box-shadow|drop-shadow|text-shadow)[^;{}]*?(?:0\s+0\s+(?:[6-9]|\d{2,})px|\d+px\s+\d+px\s+\d{2,}px)[^;{}]*", all_css)
if glow:
    add("warn", "glow", "css", f"{len(glow)} soft glow shadow(s), for example: {glow[0][:70].strip()}")
blobs = re.findall(r"radial-gradient\([^)]*\)", all_css)
big = [b for b in blobs if re.search(r"(\d{3,}px|\d{2,}%)", b)]
if len(big) > 3:
    add("warn", "blobs", "css", f"{len(big)} large radial gradients. Background blobs are a template look.")
items = [i for i in re.findall(r"animation[^;]*infinite[^;]*", all_css) if "scanning" not in i]  # a scan in progress is feedback, not decoration
if items:
    add("warn", "ambient-motion", "css", f"{len(items)} infinite animation(s). Motion should answer an action, not decorate.")
if re.search(r"@keyframes\s+(float|pulse|glow|shimmer|drift|bounce|rise|fadeup|fadeUp|slideUp|spin)\b", all_css):
    add("error", "stock-keyframes", "css", "Stock decorative keyframes (float, pulse, glow, shimmer, drift, bounce).")
if re.search(r"border-radius\s*:\s*(?!0\s*[;}!])", all_css):
    add("error", "radius", "css", "border-radius found. The shape language is cut corners.")

# 2. Type --------------------------------------------------------------------------------
fam = set(m.strip().strip('"\'') for m in re.findall(r"font-family\s*:\s*([^;}{]+)", all_css) for m in m.split(",")[:1])
if re.search(r"font-family\s*:\s*[^;}]*\b(Inter|Roboto|Space Grotesk|Poppins|Montserrat)\b", all_css):
    add("error", "default-font", "css", "Inter, Roboto, Space Grotesk, Poppins or Montserrat. These are the default picks of generated pages.")
if "@font-face" not in all_css:
    add("error", "no-bundled-font", "css", "No bundled font. A system stack alone gives every product the same voice.")
families = set(m for decl in re.findall(r'--(?:ui|mono|display)\s*:\s*([^;]+);', all_css) for m in re.findall(r'"(IBM [A-Za-z ]+|[A-Z][A-Za-z ]+)"', decl) if m not in ("Segoe UI","Segoe UI Variable Text","Helvetica Neue","SF Mono","Cascadia Mono"))
if len(families) > 3:
    add("warn", "font-count", "css", f"{len(families)} font families in tokens: {sorted(families)}")
sizes = set(re.findall(r"font-size\s*:\s*([\d.]+)px", all_css)) | set(re.findall(r"font:\s*(?:\d{3}\s+)?([\d.]+)px", all_css))
sizes = {s for s in sizes if float(s) <= 48}  # display sizes on posters and the brand sheet are not interface text
if len(sizes) > 12:
    add("warn", "size-count", "css", f"{len(sizes)} distinct font sizes ({', '.join(sorted(sizes, key=float))}). A scale has fewer steps.")
weights = set(re.findall(r"font-weight\s*:\s*(\d+)", all_css)) | set(re.findall(r"font:\s*(\d{3})\s", all_css))
shipped = {"400", "500", "600"}
bad = weights - shipped
if bad:
    add("error", "fake-weight", "css", f"Weights {sorted(bad)} are not bundled. The browser would fake them.")
if re.search(r"text-transform\s*:\s*uppercase", all_css):
    add("error", "uppercase", "css", "Uppercase text. Eyebrow labels in capitals are a template habit.")
if re.search(r"letter-spacing\s*:\s*\.?\d*\.?\d+em", all_css):
    wide = [m for m in re.findall(r"letter-spacing\s*:\s*(\.?\d*\.?\d+)em", all_css) if float(m) > 0.06]
    if wide:
        add("warn", "tracking", "css", f"{len(wide)} wide letter-spacing value(s) above .06em, usually for capital labels.")

# 3. Layout templates --------------------------------------------------------------------
for name, t in all_html.items():
    cards = re.findall(r'<(?:div|article|li)[^>]*class="[^"]*\b(?:card|feat|feature)\b[^"]*"', t)
    icons = re.findall(r'<svg[^>]*>', t)
    if len(cards) >= 6 and name.startswith("site/"):
        add("error", "icon-card-grid", name, f"{len(cards)} equal feature cards. The 'six cards with an icon each' layout is the most common template.")
    if re.search(r'class="[^"]*\bstat\b', t) and re.search(r'>\s*0\s*<', t) and name.startswith("site/"):
        add("warn", "giant-stat", name, "A giant single number in a card. Use it only if it was measured.")
    if len(re.findall(r'class="[^"]*\bfaq\b', t)) and name.startswith("site/"):
        add("warn", "faq-accordion", name, "An FAQ accordion. State the answers in the page where they matter.")
    if re.search(r"[\U0001F300-\U0001FAFF☀-➿]", body_text(t)):
        add("error", "emoji", name, "Emoji in the page text. Use drawn marks.")
    if re.search(r"<(?:h1|h2)[^>]*>[^<]*[✨⚡\U0001F680]", t):
        add("error", "emoji-heading", name, "Emoji in a heading.")

# Emoji and dingbat symbols in scripts and as character references, not only in page text.
for f in [str(x) for x in js_files + html_files]:
    tx = pathlib.Path(f).read_text(encoding="utf-8", errors="replace")
    if re.search(r"[🌀-🫿☀-➿⬀-⯿]", tx) or re.search(r"&#(?:1[2-9]\d{4}|9[7-9]\d{2}|1\d{4});", tx) or re.search(r"&#x1F[0-9A-F]{3};", tx, re.I):
        add("error", "emoji-symbol", pathlib.Path(f).name, "Emoji or a symbol character in a script or character reference. Use a drawn icon.")

# 4. Copy tells --------------------------------------------------------------------------
triplet = re.compile(r"\b([A-Z][a-z]+)\.\s+([A-Z][a-z]+)\.\s+([A-Z][a-z]+)\.")
triplet2 = re.compile(r"\b([A-Z][\w ]{2,24}\.)\s+([A-Z][\w ]{2,24}\.)\s+(?:and |Built |Made )?([A-Z][\w ]{2,24}\.)")
sources = {**{n: body_text(t) for n, t in all_html.items()}}
for f in (ROOT / "design").glob("*.md"):
    sources[f"design/{f.name}"] = read(f)
for f in (ROOT / "design" / "social").glob("*.html") if (ROOT / "design" / "social").exists() else []:
    sources[f"social/{f.name}"] = body_text(read(f))
tell_words = r"\b(seamless(?:ly)?|robust|leverag\w+|elevat\w+|vibrant|testament|pivotal|showcas\w+|unleash|supercharg\w+|cutting-edge|next-gen|game-chang\w+|revolutioni[sz]\w+|empower\w*|effortless(?:ly)?|world-class)\b"
for name, t in sources.items():
    for m in triplet.finditer(t):
        add("error", "triplet", name, f'Three short sentences in a row: "{m.group(0)}"')
        break
    else:
        for m in triplet2.finditer(t):
            add("warn", "triplet", name, f'Three parallel short phrases: "{m.group(0)[:70]}"')
            break
    for m in re.finditer(tell_words, t, re.I):
        add("error", "stock-word", name, f'"{m.group(0)}"')
        break
    if "—" in t:
        add("error", "em-dash", name, "Em dash.")
    if re.search(r"!\s", t) and name.startswith("site/"):
        add("warn", "exclaim", name, "Exclamation mark in marketing copy.")

# 5. Honesty tells (invented numbers) ----------------------------------------------------
for name, t in all_html.items():
    txt = body_text(t)
    for m in re.finditer(r"\b(\d{2,3}(?:,\d{3})+|\d+(?:\.\d+)?\s?(?:k|M)\+?)\s+(?:users|downloads|stars|trackers blocked|people|installs)\b", txt):
        add("error", "invented-number", name, f'"{m.group(0)}" looks like a statistic. Only measured numbers may appear.')
    for m in re.finditer(r"\b(trusted by|loved by|used by|join \d+)\b", txt, re.I):
        add("error", "social-proof", name, f'"{m.group(0)}" is social proof that does not exist yet.')

# 6. Spread: how many decorative effects at once ----------------------------------------
shadows = len(re.findall(r"box-shadow", all_css))
grads = len(re.findall(r"linear-gradient|radial-gradient|conic-gradient", all_css))
if grads > 24:
    add("warn", "gradient-count", "css", f"{grads} gradients in the stylesheet.")
if shadows > 24:
    add("warn", "shadow-count", "css", f"{shadows} box-shadows in the stylesheet.")

# Report ---------------------------------------------------------------------------------
errors = [f for f in findings if f[0] == "error"]
warns = [f for f in findings if f[0] == "warn"]
for lvl, rule, where, detail in sorted(findings, key=lambda f: (f[0] != "error", f[1])):
    print(f"{lvl.upper():5} {rule:16} {where:18} {detail}")
print(f"\ndesign-audit: {len(errors)} error(s), {len(warns)} warning(s)")
sys.exit(1 if errors else 0)
