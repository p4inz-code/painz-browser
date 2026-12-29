#!/usr/bin/env python3
"""Checks the rules in AGENTS.md. Run before every push:  python scripts/validate.py

Exit code 0 means no errors. Warnings do not fail the run.
Checks: required files, JSON, shell scripts, patch series, upstream pin, writing rules
(em dashes, stock words, bold lead-ins in bullets), relative links and images, the
prototype's no-native-controls rule, and consistent asset versions."""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
errors, warnings = [], []
def err(m): errors.append(m)
def warn(m): warnings.append(m)
def rel(p): return os.path.relpath(p, ROOT).replace('\\', '/')
def read(p):
    with open(p, encoding='utf-8', errors='replace') as f: return f.read()

# 1. Required files -------------------------------------------------------------------------------
REQUIRED = ['README.md', 'LICENSE', 'AGENTS.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md', 'SECURITY.md',
            'SUPPORT.md', 'PRIVACY.md', 'THIRD_PARTY_NOTICES.md', 'NOTICE', 'TRADEMARK.md', '.github/pull_request_template.md',
            '.github/FUNDING.yml', '.github/dependabot.yml', 'docs/ROADMAP.md', 'docs/AGENT_GUIDE.md', 'docs/RELEASING.md',
            'docs/TECHNICAL_OVERVIEW.md', 'docs/PLAN.md', 'upstream/VERSION', 'upstream/SHA256', 'patches/series']
for f in REQUIRED:
    if not os.path.exists(os.path.join(ROOT, f)): err(f'missing required file: {f}')

# 2. JSON ------------------------------------------------------------------------------------------
for dp, dn, fn in os.walk(ROOT):
    dn[:] = [d for d in dn if d not in ('.git', 'work', 'node_modules', 'obj')]
    for f in fn:
        if f.endswith('.json'):
            p = os.path.join(dp, f)
            try: json.loads(read(p))
            except Exception as e: err(f'{rel(p)}: invalid JSON ({e})')

# 3. Shell scripts: syntax and executable bit --------------------------------------------------------
sh = sorted(f for f in os.listdir(os.path.join(ROOT, 'scripts')) if f.endswith('.sh'))
modes = {}
try:
    out = subprocess.run(['git', 'ls-files', '-s', 'scripts'], cwd=ROOT, capture_output=True, text=True).stdout
    for line in out.splitlines():
        m = re.match(r'(\d+) \S+ \d+\t(.+)', line)
        if m: modes[m.group(2)] = m.group(1)
except Exception: pass
for f in sh:
    p = os.path.join(ROOT, 'scripts', f)
    r = subprocess.run(['bash', '-n', 'scripts/' + f], cwd=ROOT, capture_output=True, text=True)
    if r.returncode: err(f'scripts/{f}: shell syntax error: {r.stderr.strip()[:120]}')
    if b'\r' in open(p, 'rb').read(): err(f'scripts/{f}: has CRLF line endings')
    if modes and modes.get('scripts/' + f) not in (None, '100755'): err(f'scripts/{f}: not executable in git (run: git update-index --chmod=+x scripts/{f})')

# Painz's own browser modules must at least parse (skipped when node is not installed).
import shutil
if shutil.which('node'):
    for dp, dn, fn in os.walk(os.path.join(ROOT, 'ui')):
        for f in fn:
            if f.endswith('.mjs') or f.endswith('.sys.mjs'):
                r = subprocess.run(['node', '--check', os.path.join(dp, f)], capture_output=True, text=True)
                if r.returncode: err(f'{os.path.relpath(os.path.join(dp, f), ROOT)}: does not parse: {r.stderr.strip()[:160]}')

# Names Firefox removed. Each one broke Painz silently in a real build before (docs/MISTAKES.md), so they are refused here.
REMOVED = {
    'ownerGlobal': 'Firefox 153 renamed Node.ownerGlobal to documentGlobal',
    'Services.search': 'Firefox 153 removed Services.search; import SearchService',
}
for dp, dn, fn in os.walk(os.path.join(ROOT, 'ui')):
    for f in fn:
        if f.endswith(('.js', '.mjs', '.html')):
            text = open(os.path.join(dp, f), encoding='utf-8', errors='replace').read()
            for name, why in REMOVED.items():
                if name in text:
                    err(f'{os.path.relpath(os.path.join(dp, f), ROOT)}: uses {name}. {why}')

# Stray control characters (they are invisible in most editors and have broken a workflow and a page before).
for dp, dn, fn in os.walk(ROOT):
    dn[:] = [d for d in dn if d not in ('.git', 'work', 'node_modules', '_live', 'archive')]
    for name in fn:
        if not name.endswith(('.html', '.js', '.mjs', '.css', '.py', '.sh', '.yml', '.yaml', '.md', '.json', '.mn', '.build', '.conf', '.cfg', '.iss', '.patch', '.txt', '.svg')):
            continue
        p = os.path.join(dp, name)
        try: data = open(p, 'rb').read()
        except OSError: continue
        bad = [b for b in data if b < 32 and b not in (9, 10, 13)]
        if bad: err(f'{os.path.relpath(p, ROOT)}: contains {len(bad)} control character(s)')

# Workflow files must be valid YAML (a broken one silently loses its trigger). Skipped when PyYAML is not installed.
try:
    import yaml
    wf = os.path.join(ROOT, '.github', 'workflows')
    for name in sorted(os.listdir(wf)) if os.path.isdir(wf) else []:
        if name.endswith(('.yml', '.yaml')):
            try: yaml.safe_load(open(os.path.join(wf, name), encoding='utf-8'))
            except Exception as e: err(f'.github/workflows/{name}: not valid YAML: {str(e)[:120]}')
except ImportError:
    pass

# moz.build lists must be in alphabetical order or the Firefox build stops at once (found the hard way).
for dp, dn, fn in os.walk(os.path.join(ROOT, 'ui')):
    for name in fn:
        if name == 'moz.build':
            txt = open(os.path.join(dp, name), encoding='utf-8').read()
            for lm in re.finditer(r'[+]= \[(.*?)\]', txt, re.S):
                items = re.findall(r'"([^"]+)"', lm.group(1))
                if items != sorted(items): err(f'{os.path.relpath(os.path.join(dp, name), ROOT)}: a list is not in alphabetical order')

# Every GitHub Action is pinned to a full commit hash (AGENTS.md). A tag can move, a hash cannot.
wfd = os.path.join(ROOT, '.github', 'workflows')
for name in sorted(os.listdir(wfd)) if os.path.isdir(wfd) else []:
    for i, line in enumerate(open(os.path.join(wfd, name), encoding='utf-8').read().splitlines(), 1):
        m = re.match(r'\s*-?\s*uses:\s*([^@\s]+)@(\S+)', line)
        if m and not m.group(1).startswith('./') and not re.fullmatch(r'[0-9a-f]{40}', m.group(2)):
            err(f'.github/workflows/{name}:{i}: {m.group(1)} is not pinned to a commit hash')

# 4. Upstream pin and patch series --------------------------------------------------------------------
v = read(os.path.join(ROOT, 'upstream/VERSION')).strip() if os.path.exists(os.path.join(ROOT, 'upstream/VERSION')) else ''
if not re.fullmatch(r'\d+\.\d+(\.\d+)?esr', v): err(f'upstream/VERSION is not a Firefox ESR version: "{v}"')
s = read(os.path.join(ROOT, 'upstream/SHA256')).split() if os.path.exists(os.path.join(ROOT, 'upstream/SHA256')) else []
if not s or not re.fullmatch(r'[0-9a-f]{64}', s[0]): err('upstream/SHA256 does not start with a 64 character hash')
elif v and f'firefox-{v}.source.tar.xz' not in ' '.join(s): err('upstream/SHA256 names a different version than upstream/VERSION')
series = [l.split('#')[0].strip() for l in read(os.path.join(ROOT, 'patches/series')).splitlines()] if os.path.exists(os.path.join(ROOT, 'patches/series')) else []
series = [l for l in series if l]
for p in series:
    if not os.path.exists(os.path.join(ROOT, 'patches', p)): err(f'patches/series lists missing file: {p}')
if os.path.isdir(os.path.join(ROOT, 'patches')):
    for f in os.listdir(os.path.join(ROOT, 'patches')):
        if f.endswith('.patch') and f not in series: err(f'patches/{f} is not listed in patches/series')

# 5. Writing rules -------------------------------------------------------------------------------------
STOCK = ['delve', 'delving', 'crucial', 'seamless', 'seamlessly', 'robust', 'leverage', 'leveraging', 'elevate', 'vibrant',
         'testament', 'underscore', 'underscores', 'pivotal', 'showcase', 'showcasing']
PHRASES = [r"it'?s worth noting", r"let'?s dive in", r"not just [^.\n]{1,60}, but ", r"not only [^.\n]{1,60} but also "]
PROSE = ['README.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md', 'SECURITY.md', 'SUPPORT.md', 'PRIVACY.md',
         'TRADEMARK.md', 'AGENTS.md', 'NOTICE', 'THIRD_PARTY_NOTICES.md']
for d in ('docs', 'design', 'patches', 'branding', 'ui', '.github'):
    for dp, dn, fn in os.walk(os.path.join(ROOT, d)):
        dn[:] = [x for x in dn if x not in ('archive', 'node_modules', 'screenshots', 'social', 'prototype', 'assets')]
        for f in fn:
            if f.endswith('.md'): PROSE.append(rel(os.path.join(dp, f)))
for f in sorted(set(PROSE)):
    p = os.path.join(ROOT, f)
    if not os.path.exists(p): continue
    fence = False
    for n, line in enumerate(read(p).splitlines(), 1):
        if line.strip().startswith('```'): fence = not fence; continue
        if fence: continue
        text = re.sub(r'`[^`]*`', '', line)
        if '—' in text: err(f'{f}:{n}: em dash. Use a comma, colon, full stop or brackets')
        for w in ([] if f == 'AGENTS.md' else STOCK):
            if re.search(rf'\b{w}\b', text, re.I): err(f'{f}:{n}: stock word "{w}"')
        for ph in ([] if f == 'AGENTS.md' else PHRASES):
            if re.search(ph, text, re.I): err(f'{f}:{n}: banned phrase /{ph}/')
        if re.match(r'^\s*([-*]|\d+\.)\s+\*\*', text): err(f'{f}:{n}: bold lead-in in a list item. Write the point as a sentence')

# 6. Relative links and images in the main docs ----------------------------------------------------------
LINKED = ['README.md', 'CONTRIBUTING.md', 'SECURITY.md', 'SUPPORT.md', 'docs/ROADMAP.md', 'docs/AGENT_GUIDE.md', 'docs/PLAN.md', 'design/README.md']
for f in LINKED:
    p = os.path.join(ROOT, f)
    if not os.path.exists(p): continue
    base = os.path.dirname(p); txt = read(p)
    targets = re.findall(r'\]\(([^)\s]+)\)', txt) + re.findall(r'(?:src|href)="([^"]+)"', txt)
    for t in targets:
        t = t.split('#')[0].split('?')[0]
        if not t or re.match(r'^(https?:|mailto:|data:)', t): continue
        if not os.path.exists(os.path.normpath(os.path.join(base, t))): err(f'{f}: broken link or image: {t}')

# 7. The prototype: no native controls, no rounded corners, no uppercase ----------------------------------
PROTO = os.path.join(ROOT, 'design/prototype')
NATIVE = [(r'<select\b', 'native <select>'), (r'type=["\']checkbox', 'native checkbox'), (r'type=["\']radio', 'native radio'),
          (r'type=["\']range', 'native range'), (r'type=["\']color', 'native colour input'), (r'<dialog\b', 'native <dialog>'),
          (r'<textarea\b', 'native <textarea>'), (r'<details\b', 'native <details>'), (r'\bshowModal\(', 'native dialog showModal')]
for f in sorted(os.listdir(PROTO)):
    if not f.endswith(('.html', '.js')): continue
    p = os.path.join(PROTO, f); t = read(p)
    for pat, what in NATIVE:
        if re.search(pat, t): err(f'design/prototype/{f}: uses a {what}')
css = read(os.path.join(PROTO, 'styles.css')) if os.path.exists(os.path.join(PROTO, 'styles.css')) else ''
for m in re.finditer(r'border-radius\s*:\s*([^;}]+)', css):
    if m.group(1).strip() not in ('0', '0px', 'inherit'): err(f'design/prototype/styles.css: rounded corner "{m.group(0)}" (the design has none)')
if re.search(r'text-transform\s*:\s*uppercase', css): err('design/prototype/styles.css: uppercase text (the design uses sentence case)')

# 8. One asset version across the prototype pages ----------------------------------------------------------
vers = {}
for f in os.listdir(PROTO):
    if f.endswith('.html'):
        for m in re.finditer(r'(?:styles\.css|app\.js|widgets\.js|screens\.js|motion\.js|shim\.js|index\.html)\?v=(\d+)', read(os.path.join(PROTO, f))):
            vers.setdefault(m.group(1), set()).add(f)
if len(vers) > 1: warn('prototype pages use different asset versions: ' + ', '.join(f'v={k} in {sorted(x)}' for k, x in vers.items()))

# Report -----------------------------------------------------------------------------------------------------
for w in warnings: print('warning:', w)
for e in errors: print('error:  ', e)
print(f'\n{len(errors)} error(s), {len(warnings)} warning(s)')
sys.exit(1 if errors else 0)
