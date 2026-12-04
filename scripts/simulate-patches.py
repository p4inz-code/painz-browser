#!/usr/bin/env python3
"""Applies patches/series, in order, to throw-away copies of just the files the patches touch, from an unpacked source tree.
Fast and light: no full source copy. Usage: simulate-patches.py [source-dir]   (default work/src)
It reads each patch for the files it changes, copies them, applies the series, and reports which patch fails."""
import pathlib, re, shutil, subprocess, sys, tempfile

root = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else root / "work" / "src")
series = [l.split("#")[0].strip() for l in (root / "patches" / "series").read_text(encoding="utf-8").splitlines()]
series = [s for s in series if s]
tmp = pathlib.Path(tempfile.mkdtemp())
for name in series:
    for f in re.findall(r"^\+\+\+ b/(\S+)", (root / "patches" / name).read_text(encoding="utf-8"), re.M):
        dst = tmp / f
        if not dst.exists():
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy(src / f, dst)
bad = 0
for name in series:
    r = subprocess.run(["patch", "-p1", "--forward", "-d", str(tmp), "-i", str((root / "patches" / name).resolve())], capture_output=True, text=True)
    print(f"{name}: {'ok' if r.returncode == 0 else 'FAILED'}")
    if r.returncode:
        bad += 1
        print(r.stdout + r.stderr)
sys.exit(1 if bad else 0)
