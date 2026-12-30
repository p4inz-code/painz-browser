#!/usr/bin/env python3
"""Makes a copy of a finished Painz with the interface of this checkout laid over it, so a change can be tried in the real
browser in a minute instead of after a two hour build. It covers everything under ui/, config/, the texts of
scripts/brand-text.py and the pictures of scripts/brand-art.py. From patches/ it covers only
0007, the private window's name. The other patches and a new Firefox need a build.
The copy is for testing only. Its files no longer match the published hashes, so Doctor will say so.
Usage: python3 scripts/try-ui.py <installed or unpacked Painz> <new folder>"""
import importlib.util, pathlib, re, shutil, subprocess, sys, tempfile, zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONTENT = "chrome/browser/content/browser/painz/"


def load(name):
    spec = importlib.util.spec_from_file_location(name.replace("-", "_"), ROOT / f"scripts/{name}.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def text_changes():
    # brand-text.py works on the source when it runs, so only its list is read here.
    s = (ROOT / "scripts/brand-text.py").read_text(encoding="utf-8")
    space = {}
    exec(s[s.index("BRANDS ="):s.index("\nfor name, old, new")], space)
    return [(name.split("/locales/en-US/")[1], old, new) for name, old, new in space["CHANGES"]]


def main():
    src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    if dst.exists():
        sys.exit(f"{dst} is there already. Give a folder that does not exist yet.")
    entries = load("brand-scan").entries
    art, svg = set(load("brand-art").NAMES), (ROOT / "ui/branding/disc.svg").read_bytes()
    icons = {p.name: p for p in (ROOT / "ui/chrome/icons").glob("*.svg")}
    texts, done, missing = text_changes(), [], []
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run([sys.executable, str(ROOT / "scripts/make-setup-page.py"), tmp], check=True, stdout=subprocess.DEVNULL)
        pages = {p.relative_to(tmp).as_posix(): p.read_bytes() for p in pathlib.Path(tmp).rglob("*") if p.is_file()}
    modules = {p.name: p.read_bytes() for p in (ROOT / "ui/painz").glob("*.sys.mjs")}
    shutil.copytree(src, dst, symlinks=True)
    for jar in ("omni.ja", "browser/omni.ja"):
        seen = set()
        with zipfile.ZipFile(dst / jar, "w") as z:
            def put(name, data):
                z.writestr(zipfile.ZipInfo(name, (2010, 1, 1, 0, 0, 0)), data)
            for name, read in entries(src / jar):
                data, base = read(), name.split("/")[-1]
                new = data
                if name.startswith("modules/painz/"):
                    new = modules.get(base, data)
                elif name.startswith(CONTENT):
                    new = pages.get(name[len(CONTENT):], data)
                elif base in ("painz.css", "painz-preferences.css"):
                    new = (ROOT / "ui/chrome" / base).read_bytes()
                elif name.startswith("chrome/browser/skin/") and base in icons:
                    new = icons[base].read_bytes()
                elif base in art:
                    new = svg
                elif name.startswith("localization/en-US/"):
                    for path, old, repl in texts:
                        if name.endswith(path):
                            new = new.replace(old.encode(), repl.encode())
                elif base == "aboutPrivateBrowsing.html" and b"<title>" not in data:
                    new = data.replace(b"<link", b"<title>Private window</title>\n    <link", 1)
                if new != data:
                    done.append(name)
                seen.add(name)
                put(name, new)
            if jar.startswith("browser"):
                for wanted, files in (("modules/painz/", modules), (CONTENT, pages)):
                    for name, data in files.items():
                        if wanted + name not in seen and not name.startswith("builtin-themes/"):
                            put(wanted + name, data)
                            missing.append(name)
    shutil.copy(ROOT / "config/painz.cfg", dst / "painz.cfg")
    shutil.copy(ROOT / "config/distribution/policies.json", dst / "distribution/policies.json")
    version = (ROOT / "config/VERSION").read_text().strip()
    (dst / "defaults/pref/painz-version.js").write_text(
        f'pref("painz.version", "{version}");\npref("painz.update.channel", "{"beta" if "-" in version else "stable"}");\n')
    print(f"{dst}: {len(done)} files changed, {len(missing)} added, version {version} (interface only, not a build)")


if __name__ == "__main__":
    main()
