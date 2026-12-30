#!/usr/bin/env python3
"""Looks through a finished build for places where a person could still read Firefox or Nightly as the name of the product
(milestone 1.3). It reads the English text files in both omni.ja archives, resolves nothing and guesses nothing: a line
counts when its own text says "Firefox", "Nightly" or "Mozilla". Lines that have to keep the name are listed in
config/brand-allow.txt, each with the reason.
Usage: python3 scripts/brand-scan.py <app folder> [report.md]     Exit code 1 when a line is not explained."""
import pathlib, re, struct, sys, zlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORD = re.compile(r"\b(Firefox|Nightly|Mozilla)\b")


def entries(path):
    """The files of an omni.ja. Firefox moves the archive's index to the front, which Python's zipfile does not accept."""
    data = path.read_bytes()
    end = data.rfind(b"PK\x05\x06")
    count, _, at = struct.unpack_from("<HII", data, end + 10)
    for _ in range(count):
        if data[at:at + 4] != b"PK\x01\x02":
            raise SystemExit(f"{path}: the index is not readable")
        method, = struct.unpack_from("<H", data, at + 10)
        packed, = struct.unpack_from("<I", data, at + 20)
        n, x, c = struct.unpack_from("<HHH", data, at + 28)
        local, = struct.unpack_from("<I", data, at + 42)
        name = data[at + 46:at + 46 + n].decode()
        at += 46 + n + x + c

        def read(local=local, packed=packed, method=method):
            ln, lx = struct.unpack_from("<HH", data, local + 26)
            raw = data[local + 30 + ln + lx:local + 30 + ln + lx + packed]
            return raw if method == 0 else zlib.decompress(raw, -15)
        yield name, read


def lines(name, text):
    """(key, text) for each message. A Fluent message goes on over the indented lines below it."""
    if name.endswith(".ftl"):
        key = "?"
        for line in text.splitlines():
            if line.startswith("#"):
                continue
            m = re.match(r"(-?[A-Za-z][\w-]*)\s*=\s*(.*)", line)
            if m:
                key, line = m.group(1), m.group(2)
            yield key, line.strip()
    else:
        for line in text.splitlines():
            m = re.match(r"\s*([^#!=\s][^=]*?)\s*=\s*(.*)", line)
            if m:
                yield m.group(1), m.group(2)


def main():
    app = pathlib.Path(sys.argv[1])
    allow = []
    for line in (ROOT / "config" / "brand-allow.txt").read_text(encoding="utf-8").splitlines():
        if line.strip() and not line.startswith("#"):
            pattern, why = line.split("\t", 1)
            allow.append((re.compile(pattern), why.strip()))
    found, allowed, files = [], 0, 0
    for jar in (app / "omni.ja", app / "browser" / "omni.ja"):
        for name, read in entries(jar):
            if not name.endswith((".ftl", ".properties")):
                continue
            files += 1
            for key, text in lines(name, read().decode("utf-8", "replace")):
                shown = re.sub(r"https?://\S+|\{[^}]*\}|<[^>]*>", " ", text)
                if WORD.search(shown):
                    where = f"{name.split('/')[-1]}:{key}"
                    if any(p.search(where) or p.search(text) for p, _ in allow):
                        allowed += 1
                    else:
                        found.append((where, text[:140]))
    out = [f"# Brand scan", "", f"{files} text files read, {allowed} lines explained in config/brand-allow.txt, {len(found)} not explained.", ""]
    out += [f"- `{w}` {t}" for w, t in found]
    if len(sys.argv) > 2:
        pathlib.Path(sys.argv[2]).write_text("\n".join(out) + "\n", encoding="utf-8")
    print("\n".join(out))
    sys.exit(1 if found or not files else 0)


if __name__ == "__main__":
    main()
