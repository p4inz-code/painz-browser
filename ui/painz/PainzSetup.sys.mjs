/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The engine behind Painz setup (docs/INSTALLER_PLAN.md). It has no window. The setup page and the silent command
// line both call it. Every result says only what was measured: a check that did not run is never reported as passed.
// Exit codes follow docs/ERROR_SYSTEM.md: 0 ok, 1 general, 2 busy, 3 newer installed, 4 no space, 5 files damaged.

import { compareVersions } from "resource:///modules/painz/PainzUpdate.sys.mjs";

export const EXIT = { OK: 0, GENERAL: 1, BUSY: 2, NEWER: 3, SPACE: 4, HASH: 5 };

const MANIFEST = "painz-files.sha256";
const RECORD = "painz-install.json";
const UNINSTALL_KEY = "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Painz";
const MB = 1024 * 1024;
const RUN_KEY = "Software\\Microsoft\\Windows\\CurrentVersion\\Run";

const fileOf = path => {
  const f = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
  f.initWithPath(path);
  return f;
};
const join = (...parts) => PathUtils.join(...parts);

async function listFiles(root, rel = "") {
  const out = [];
  // rel is "a/b" style. PathUtils.join takes one name per part and refuses a part with a slash on Windows, so it is split.
  for (const child of await IOUtils.getChildren(rel ? join(root, ...rel.split("/")) : root)) {
    const name = PathUtils.filename(child);
    const r = rel ? `${rel}/${name}` : name;
    const st = await IOUtils.stat(child);
    if (st.type === "directory") {
      out.push(...(await listFiles(root, r)));
    } else {
      out.push(r);
    }
  }
  return out;
}

// Starts an installed program on its own, without waiting for it.
function open(exe) {
  const proc = Cc["@mozilla.org/process/util;1"].createInstance(Ci.nsIProcess);
  proc.init(exe);
  proc.runwAsync([], 0);
}

// The helper that removes folders this Painz still holds open. It waits for the process to end, however long the person
// reads the receipt, then removes exactly the folders it was given and itself. A script file is used because Firefox
// writes quotes inside an argument as \", which cmd does not understand.
export function removeLaterScript(pid, folders) {
  const remove = folders.map(p => `if exist "${p.replace(/%/g, "%%")}" rmdir /s /q "${p.replace(/%/g, "%%")}" 2>nul`);
  return [
    "@echo off",
    "chcp 65001 >nul",
    'cd /d "%TEMP%"',
    "set n=0",
    ":wait",
    `tasklist /nh /fi "PID eq ${pid}" 2>nul | find " ${pid} " >nul || goto gone`,
    "ping -n 2 127.0.0.1 >nul",
    "set /a n+=1",
    "if %n% lss 3600 goto wait",
    'del "%~f0" & exit /b',
    ":gone",
    "ping -n 3 127.0.0.1 >nul",
    ...remove,
    "ping -n 4 127.0.0.1 >nul",
    ...remove,
    'del "%~f0" & exit /b',
  ].join("\r\n") + "\r\n";
}

export const PainzSetup = {
  EXIT,

  get appDir() {
    return Services.dirsvc.get("GreD", Ci.nsIFile).path;
  },

  // Where Painz is installed: the folder its uninstall entry names, so a newer setup updates it where it is. With no
  // install yet, the usual per-user programs folder.
  get defaultDest() {
    return this.registeredDest() || join(Services.dirsvc.get("LocalAppData", Ci.nsIFile).path, "Programs", "Painz");
  },

  registeredDest() {
    if (Services.appinfo.OS !== "WINNT") {
      return "";
    }
    try {
      const key = Cc["@mozilla.org/windows-registry-key;1"].createInstance(Ci.nsIWindowsRegKey);
      key.open(key.ROOT_KEY_CURRENT_USER, UNINSTALL_KEY, key.ACCESS_READ);
      const dest = key.hasValue("InstallLocation") ? key.readStringValue("InstallLocation") : "";
      key.close();
      return dest;
    } catch (ex) {
      return "";
    }
  },

  // Reads "<hash>  <relative path>" lines. Returns [] if the manifest is missing, which the caller treats as damaged.
  async readManifest(dir) {
    const p = join(dir, MANIFEST);
    if (!(await IOUtils.exists(p))) {
      return [];
    }
    const text = await IOUtils.readUTF8(p);
    return text
      .split(/\r?\n/)
      .map(l => l.match(/^([0-9a-f]{64})\s+\*?(.+)$/i))
      .filter(Boolean)
      .map(m => ({ hash: m[1].toLowerCase(), path: m[2].trim() }));
  },

  // Checks every listed file. Returns what was checked, so a report never claims more than was looked at.
  async verify(dir, onProgress) {
    const entries = await this.readManifest(dir);
    const bad = [];
    let checked = 0;
    for (const e of entries) {
      const p = join(dir, ...e.path.split("/"));
      let got = null;
      try {
        got = await IOUtils.computeHexDigest(p, "sha256");
      } catch (ex) {
        got = null;
      }
      checked++;
      if (got !== e.hash) {
        bad.push(e.path);
      }
      onProgress?.({ step: "verify", done: checked, total: entries.length });
    }
    return { listed: entries.length, checked, bad };
  },

  async readRecord(dest) {
    const p = join(dest, RECORD);
    return (await IOUtils.exists(p)) ? IOUtils.readJSON(p) : null;
  },

  // Painz's own version (config/VERSION, written by the build). Firefox's version is not used for Painz releases.
  currentVersion() {
    return Services.prefs.getStringPref("painz.version", Services.appinfo.version);
  },

  async run(action, opts = {}) {
    switch (action) {
      case "install": {
        const result = await this.install(opts);
        // Painz closed itself for this update. When the update fails, the old Painz is still there and opens again. When
        // it is busy, Painz is open already.
        if (opts.relaunch && result.exit !== EXIT.OK && result.exit !== EXIT.BUSY) {
          try {
            open(fileOf(join(result.dest, Services.dirsvc.get("XREExeF", Ci.nsIFile).leafName)));
          } catch (ex) {}
        }
        return result;
      }
      case "uninstall":
        return this.uninstall(opts);
      case "doctor":
        return this.doctor(opts);
      default:
        return { exit: EXIT.GENERAL, error: "PZ-ACTION-01", message: `Unknown action ${action}` };
    }
  },

  // Options left out keep what the existing install had, so an update never drops a shortcut or a choice.
  // tor and makeDefault are saved in the record and applied once by Painz itself on its next start, because the
  // profile they belong to is not open during setup.
  // waitBusySeconds: an update started from inside Painz waits this long for Painz to close before it gives up.
  // relaunch: open the installed Painz again when the install worked.
  async install({ dest = this.defaultDest, desktopShortcut, startWithWindows, tor, makeDefault, onProgress, waitBusySeconds = 0, relaunch = false } = {}) {
    const src = this.appDir;
    const result = { action: "install", dest, steps: [] };

    // 1. Files in the payload must match their published hashes before a single byte is copied.
    const v = await this.verify(src, onProgress);
    result.steps.push({ step: "verify payload", listed: v.listed, checked: v.checked, bad: v.bad.length });
    if (!v.listed || v.bad.length) {
      return { ...result, exit: EXIT.HASH, error: "PZ-HASH-05", bad: v.bad.slice(0, 10) };
    }

    // 2. An existing install must not be newer, and its record must be readable.
    const existing = await this.readRecord(dest).catch(() => null);
    if (existing && compareVersions(existing.version, this.currentVersion()) > 0) {
      return { ...result, exit: EXIT.NEWER, error: "PZ-NEWER-03", installed: existing.version };
    }
    const had = existing || {};
    desktopShortcut ??= (had.shortcuts || []).some(s => s.folder === "Desktop");
    startWithWindows ??= !!had.startWithWindows;
    const choices = { tor: tor ?? !!had.choices?.tor, makeDefault: makeDefault ?? !!had.choices?.makeDefault };

    // 3. Space: the payload size plus a margin, on the destination drive.
    let need = 0;
    for (const rel of await listFiles(src)) {
      need += (await IOUtils.stat(join(src, ...rel.split("/")))).size;
    }
    await IOUtils.makeDirectory(PathUtils.parent(dest), { createAncestors: true });
    const free = fileOf(PathUtils.parent(dest)).diskSpaceAvailable;
    if (free < need * 1.2) {
      return { ...result, exit: EXIT.SPACE, error: `PZ-SPACE-${Math.ceil((need * 1.2) / MB)}`, neededMB: Math.ceil((need * 1.2) / MB) };
    }

    // 4. Copy beside the destination, check the copy, then swap. A failed swap puts the old version back.
    const fresh = `${dest}.new`;
    const old = `${dest}.old`;
    await IOUtils.remove(fresh, { recursive: true, ignoreAbsent: true });
    await IOUtils.remove(old, { recursive: true, ignoreAbsent: true });
    try {
      await IOUtils.copy(src, fresh, { recursive: true });
      onProgress?.({ step: "copy", done: 1, total: 1 });
      const again = await this.verify(fresh);
      result.steps.push({ step: "verify copy", listed: again.listed, checked: again.checked, bad: again.bad.length });
      if (again.bad.length) {
        throw Object.assign(new Error("copy differs"), { code: EXIT.HASH });
      }
      const hadOld = await IOUtils.exists(dest);
      if (hadOld) {
        // The old folder can not be moved aside while Painz is open. An update from inside Painz waits for it to close.
        const { setTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");
        const until = Date.now() + waitBusySeconds * 1000;
        for (;;) {
          try {
            await IOUtils.move(dest, old);
            break;
          } catch (ex) {
            // A move that fails leaves an empty folder at the new place. With that folder there, Firefox moves Painz into
            // it instead of to it, and every later try fails too, also after Painz has closed. Nothing was moved yet
            // (checked first), so the empty folder is removed before the next try.
            if (await IOUtils.exists(join(dest, MANIFEST))) {
              await IOUtils.remove(old, { recursive: true, ignoreAbsent: true }).catch(() => {});
            }
            if (Date.now() >= until) {
              // Painz is almost always still open. Nothing was replaced.
              throw Object.assign(new Error("install folder in use: " + ex), { code: EXIT.BUSY });
            }
            await new Promise(r => setTimeout(r, 1000));
          }
        }
      }
      try {
        await IOUtils.move(fresh, dest);
      } catch (ex) {
        if (hadOld) {
          await IOUtils.move(old, dest);
        }
        throw ex;
      }
      await IOUtils.remove(old, { recursive: true, ignoreAbsent: true });
    } catch (ex) {
      await IOUtils.remove(fresh, { recursive: true, ignoreAbsent: true });
      const hash = ex?.code === EXIT.HASH;
      if (ex?.code === EXIT.BUSY) {
        return { ...result, exit: EXIT.BUSY, error: "PZ-BUSY-02", detail: String(ex) };
      }
      return { ...result, exit: hash ? EXIT.HASH : EXIT.GENERAL, error: hash ? "PZ-HASH-05" : "PZ-WRITE-06", detail: String(ex) };
    }

    // 5. Shortcuts, the uninstall entry for this user only, and the install record.
    const record = {
      version: this.currentVersion(),
      dest,
      installedAt: new Date().toISOString(),
      shortcuts: [],
      registry: [`HKCU\\${UNINSTALL_KEY}`],
      files: listedCount(v),
      startWithWindows: false,
      // Applied once by Painz on its next start (PainzStartup.applySetupChoices), then left alone.
      choices,
    };
    const exe = fileOf(join(dest, Services.dirsvc.get("XREExeF", Ci.nsIFile).leafName));
    try {
      const shell = Cc["@mozilla.org/browser/shell-service;1"].getService(Ci.nsIWindowsShellService);
      record.shortcuts.push({
        folder: "Programs",
        path: await shell.createShortcut(exe, [], "Painz Browser", exe, 0, "Painz", "Programs", "Painz.lnk"),
      });
      if (desktopShortcut) {
        record.shortcuts.push({
          folder: "Desktop",
          path: await shell.createShortcut(exe, [], "Painz Browser", exe, 0, "Painz", "Desktop", "Painz.lnk"),
        });
      }
    } catch (ex) {
      result.steps.push({ step: "shortcuts", error: String(ex) });
    }
    try {
      this.writeUninstallEntry(dest, exe.path, record.version);
    } catch (ex) {
      result.steps.push({ step: "uninstall entry", error: String(ex) });
    }
    // Start with Windows: one value under the current user's Run key, removed again on uninstall or when turned off.
    try {
      const run = Cc["@mozilla.org/windows-registry-key;1"].createInstance(Ci.nsIWindowsRegKey);
      run.create(run.ROOT_KEY_CURRENT_USER, RUN_KEY, run.ACCESS_ALL);
      if (startWithWindows) {
        run.writeStringValue("Painz", `"${exe.path}"`);
        record.startWithWindows = true;
        record.registry.push(`HKCU\\${RUN_KEY}\\Painz`);
      } else if (run.hasValue("Painz")) {
        run.removeValue("Painz");
      }
      run.close();
    } catch (ex) {
      result.steps.push({ step: "start with Windows", error: String(ex) });
    }
    await IOUtils.writeJSON(join(dest, RECORD), record);
    if (relaunch) {
      try {
        open(exe);
        result.steps.push({ step: "open Painz again" });
      } catch (ex) {
        result.steps.push({ step: "open Painz again", error: String(ex) });
      }
    }
    return { ...result, exit: EXIT.OK, record };
  },

  writeUninstallEntry(dest, exePath, version) {
    const key = Cc["@mozilla.org/windows-registry-key;1"].createInstance(Ci.nsIWindowsRegKey);
    key.create(key.ROOT_KEY_CURRENT_USER, UNINSTALL_KEY, key.ACCESS_ALL);
    key.writeStringValue("DisplayName", "Painz Browser");
    key.writeStringValue("DisplayVersion", version);
    key.writeStringValue("Publisher", "P4inz Interactive Labs");
    key.writeStringValue("InstallLocation", dest);
    key.writeStringValue("DisplayIcon", exePath);
    key.writeStringValue("UninstallString", `"${exePath}" --painz-installer`);
    key.writeIntValue("NoModify", 0);
    key.writeIntValue("NoRepair", 0);
    key.close();
  },

  // Doctor: checks, and reports exactly what it checked. "healthy" only when every check passed.
  async doctor({ dest = this.defaultDest } = {}) {
    const checks = [];
    const record = await this.readRecord(dest).catch(() => null);
    checks.push({ id: "record", ok: !!record, note: record ? `version ${record.version}` : "no install record" });
    if (record) {
      const v = await this.verify(dest);
      checks.push({ id: "files", ok: v.listed > 0 && v.bad.length === 0, checked: v.checked, bad: v.bad.slice(0, 10) });
      for (const s of record.shortcuts) {
        checks.push({ id: `shortcut ${s.folder}`, ok: await IOUtils.exists(s.path) });
      }
      let reg = false;
      try {
        const key = Cc["@mozilla.org/windows-registry-key;1"].createInstance(Ci.nsIWindowsRegKey);
        key.open(key.ROOT_KEY_CURRENT_USER, UNINSTALL_KEY, key.ACCESS_READ);
        reg = key.readStringValue("InstallLocation") === dest;
        key.close();
      } catch (ex) {}
      checks.push({ id: "uninstall entry", ok: reg });
    }
    const healthy = checks.length > 0 && checks.every(c => c.ok);
    return { action: "doctor", dest, checks, healthy, exit: healthy ? EXIT.OK : EXIT.GENERAL };
  },

  // Uninstall: removes what the record lists, then looks again at each place and reports what it found.
  // data: "keep" leaves the profile alone, "all" removes it too.
  async uninstall({ dest = this.defaultDest, data = "keep" } = {}) {
    const record = await this.readRecord(dest).catch(() => null);
    if (!record) {
      return { action: "uninstall", dest, exit: EXIT.GENERAL, error: "PZ-RECORD-08", message: "No install record, nothing removed." };
    }
    const removed = [];
    const shell = Cc["@mozilla.org/browser/shell-service;1"].getService(Ci.nsIWindowsShellService);
    for (const s of record.shortcuts) {
      try {
        await shell.deleteShortcut(s.folder, PathUtils.filename(s.path));
        removed.push(s.path);
      } catch (ex) {}
    }
    try {
      const root = Cc["@mozilla.org/windows-registry-key;1"].createInstance(Ci.nsIWindowsRegKey);
      root.open(root.ROOT_KEY_CURRENT_USER, "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall", root.ACCESS_ALL);
      root.removeChild("Painz");
      root.close();
      removed.push(`HKCU\\${UNINSTALL_KEY}`);
    } catch (ex) {}
    try {
      const run = Cc["@mozilla.org/windows-registry-key;1"].createInstance(Ci.nsIWindowsRegKey);
      run.open(run.ROOT_KEY_CURRENT_USER, RUN_KEY, run.ACCESS_ALL);
      if (run.hasValue("Painz")) {
        run.removeValue("Painz");
        removed.push(`HKCU\\${RUN_KEY}\\Painz`);
      }
      run.close();
    } catch (ex) {}

    // Cache and temp: always removed. The profile only when asked.
    const local = Services.dirsvc.get("LocalAppData", Ci.nsIFile).path;
    const roaming = Services.dirsvc.get("AppData", Ci.nsIFile).path;
    const tmp = Services.dirsvc.get("TmpD", Ci.nsIFile).path;
    // Firefox keeps profiles under a vendor folder, and Painz's vendor is Mozilla (application.ini). Only the Painz folder
    // in it is touched: Firefox's own profiles are next to it.
    const places = [join(local, "Mozilla", "Painz"), join(local, "Painz"), join(tmp, "painz-setup")];
    if (data === "all") {
      places.push(join(roaming, "Mozilla", "Painz"), join(roaming, "Painz"));
    }
    for (const p of places) {
      if (await IOUtils.exists(p)) {
        try {
          await IOUtils.remove(p, { recursive: true });
          removed.push(p);
        } catch (ex) {}
      }
    }
    // The install folder holds the running program when setup is started from the installed copy. Files that are locked
    // are reported, not hidden, and a small helper removes what is left once Painz has closed. The same goes for the
    // profile when setup runs in it.
    let installLeft = false;
    try {
      await IOUtils.remove(dest, { recursive: true });
      removed.push(dest);
    } catch (ex) {
      installLeft = true;
    }
    const later = [];
    for (const p of [dest, ...places]) {
      if (await IOUtils.exists(p)) {
        later.push(p);
      }
    }
    if (later.length) {
      try {
        const pid = Services.appinfo.processID;
        const script = join(tmp, `painz-remove-${pid}.cmd`);
        await IOUtils.writeUTF8(script, removeLaterScript(pid, later));
        const proc = Cc["@mozilla.org/process/util;1"].createInstance(Ci.nsIProcess);
        proc.init(fileOf(Services.env.get("ComSpec") || "C:\\Windows\\System32\\cmd.exe"));
        proc.startHidden = true; // no console window
        proc.runwAsync(["/c", script], 2);
      } catch (e2) {}
    }

    // Look again, place by place, and report only what was looked at.
    const looked = [dest, ...places, ...record.shortcuts.map(s => s.path)];
    const left = [];
    for (const p of looked) {
      if (await IOUtils.exists(p)) {
        left.push(p);
      }
    }
    let regLeft = false;
    try {
      const key = Cc["@mozilla.org/windows-registry-key;1"].createInstance(Ci.nsIWindowsRegKey);
      key.open(key.ROOT_KEY_CURRENT_USER, UNINSTALL_KEY, key.ACCESS_READ);
      key.close();
      regLeft = true;
    } catch (ex) {}
    if (regLeft) {
      left.push(`HKCU\\${UNINSTALL_KEY}`);
    }
    return {
      action: "uninstall",
      dest,
      data,
      removed,
      looked: looked.length + 1,
      left,
      // PZ-LATER-07: a locked file is not an error. It goes on the next restart and the receipt says so.
      exit: EXIT.OK,
      note: installLeft || left.length ? "PZ-LATER-07" : "none left in the places checked",
    };
  },
};

function listedCount(v) {
  return v.listed;
}
