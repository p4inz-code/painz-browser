/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The Painz updater (decision 54). Mozilla's own updater stays off (DisableAppUpdate); this one asks only Painz's own
// release page on GitHub.
//
// What it does, in order:
//   1. Check: reads the list of releases from api.github.com, with no cookies. It picks the newest release that is newer
//      than this build, for this system, on this channel (a beta build also sees beta releases).
//   2. Download: fetches the installer for this system into the profile, with real progress, and reads its published
//      SHA-256. The file is checked against it. A file that does not match is deleted and never run.
//   3. Install, only when the person says so:
//      Windows: runs the downloaded setup with /silent /update. Painz closes, the setup waits for it, checks every file,
//      swaps the folders (the old one comes back if the swap fails) and opens Painz again with its tabs.
//      Linux AppImage: puts the new AppImage in place of the running one and restarts.
//      Any other Linux install: shows the release page, because Painz can not know how it was installed.
//
// When it runs: a check when the person asks, and once a day on its own when "Check for updates" is on (the default),
// starting after the first-run page is finished. It never installs anything on its own.

export const REPO = "p4inz-code/painz-browser";
export const RELEASES_API = `https://api.github.com/repos/${REPO}/releases?per_page=20`;
export const RELEASES_PAGE = `https://github.com/${REPO}/releases`;
export const DAY_MS = 24 * 60 * 60 * 1000;

const PREF_AUTO = "painz.update.autoCheck";
const PREF_LAST = "painz.update.lastCheck";
const PREF_CHANNEL = "painz.update.channel";

// "0.1.0-beta.2" -> { nums: [0, 1, 0], pre: ["beta", 2] }. A leading "v" is ignored. Returns null for anything else.
export function parseVersion(text) {
  const m = String(text || "").trim().match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/);
  if (!m) {
    return null;
  }
  const pre = m[4] ? m[4].split(".").map(p => (/^\d+$/.test(p) ? Number(p) : p)) : [];
  return { nums: [Number(m[1]), Number(m[2]), Number(m[3])], pre };
}

// Semantic version order: 1 when a is newer, -1 when b is newer, 0 when equal. A release is newer than its own betas.
// Text that is not a version sorts below every version, so it can never look like an update.
export function compareVersions(a, b) {
  const x = parseVersion(a);
  const y = parseVersion(b);
  if (!x || !y) {
    return x ? 1 : y ? -1 : 0;
  }
  for (let i = 0; i < 3; i++) {
    if (x.nums[i] !== y.nums[i]) {
      return x.nums[i] > y.nums[i] ? 1 : -1;
    }
  }
  if (!x.pre.length || !y.pre.length) {
    return x.pre.length === y.pre.length ? 0 : x.pre.length ? -1 : 1;
  }
  for (let i = 0; i < Math.max(x.pre.length, y.pre.length); i++) {
    const p = x.pre[i];
    const q = y.pre[i];
    if (p === undefined || q === undefined) {
      return p === undefined ? -1 : 1;
    }
    if (p === q) {
      continue;
    }
    if (typeof p === "number" && typeof q === "number") {
      return p > q ? 1 : -1;
    }
    if (typeof p === "number" || typeof q === "number") {
      return typeof p === "number" ? -1 : 1;
    }
    return p > q ? 1 : -1;
  }
  return 0;
}

// The installer file this system needs from a release, and the checksum file published beside it.
export function assetFor(release, platform) {
  const assets = release?.assets || [];
  const want = platform === "win" ? /^painz-Setup-.+\.exe$/ : platform === "appimage" ? /^painz-browser-.+-linux-x86_64\.AppImage$/ : null;
  if (!want) {
    return null;
  }
  const file = assets.find(a => want.test(a.name));
  const sum = file && assets.find(a => a.name === `${file.name}.sha256`);
  if (!file || !sum) {
    return null;
  }
  return { name: file.name, url: file.browser_download_url, size: file.size || 0, sumUrl: sum.browser_download_url };
}

// The newest release newer than `current` that has an installer for this system. Drafts never count. A stable build
// sees only stable releases; a beta build also sees betas.
export function pickUpdate(releases, current, { platform, channel = "stable" } = {}) {
  let best = null;
  for (const r of Array.isArray(releases) ? releases : []) {
    if (!r || r.draft || (r.prerelease && channel !== "beta")) {
      continue;
    }
    const version = String(r.tag_name || "").replace(/^v/, "");
    if (!parseVersion(version) || compareVersions(version, current) <= 0) {
      continue;
    }
    if (best && compareVersions(version, best.version) <= 0) {
      continue;
    }
    best = { version, page: r.html_url || RELEASES_PAGE, notes: String(r.body || "").slice(0, 4000), asset: assetFor(r, platform) };
  }
  return best;
}

// The hash for `name` from a checksum file: "<64 hex>  <name>" lines, or one bare hash.
export function parseSha256(text, name) {
  const lines = String(text || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  for (const l of lines) {
    const m = l.match(/^([0-9a-fA-F]{64})(?:\s+\*?(.+))?$/);
    if (m && (!m[2] || m[2].trim() === name)) {
      return m[1].toLowerCase();
    }
  }
  return null;
}

// Whether the daily check is due. Never before the first-run page is done, never when switched off.
export function checkDue({ auto, firstRunDone, lastCheck, now }) {
  return !!auto && !!firstRunDone && (!lastCheck || now - lastCheck >= DAY_MS || lastCheck > now);
}

// Plain-language errors (docs/ERROR_SYSTEM.md). "Nothing was changed" is true for each of them.
export const ERRORS = {
  "PZ-UPD-01": "Painz could not reach its release page. Check the connection and try again. Nothing was changed.",
  "PZ-UPD-02": "This release has no installer for this system yet. Nothing was changed.",
  "PZ-UPD-03": "The download stopped before it finished. Try again. Nothing was changed.",
  "PZ-UPD-04": "The download did not match its published SHA-256, so it was deleted and not run. Nothing was changed.",
  "PZ-UPD-05": "There is not enough free space for the update. Free some space and try again. Nothing was changed.",
  "PZ-UPD-06": "Painz could not start the update. Try again, or download it from the release page. Nothing was changed.",
};

const fail = (code, extra = {}) => Object.assign(new Error(ERRORS[code]), { code, ...extra });

export const PainzUpdate = {
  // idle | checking | none | available | downloading | ready | error
  state: { status: "idle", progress: 0 },
  listeners: new Set(),
  busy: null,
  timer: null,

  currentVersion() {
    return Services.prefs.getStringPref("painz.version", "0.0.0");
  },

  channel() {
    const set = Services.prefs.getStringPref(PREF_CHANNEL, "");
    return set || (parseVersion(this.currentVersion())?.pre.length ? "beta" : "stable");
  },

  // win, appimage, or linux (an archive install, which can only be pointed at the release page).
  platform() {
    if (Services.appinfo.OS === "WINNT") {
      return "win";
    }
    return Services.env.exists("APPIMAGE") && Services.env.get("APPIMAGE") ? "appimage" : "linux";
  },

  set(patch) {
    this.state = { ...this.state, ...patch };
    for (const fn of this.listeners) {
      try {
        fn(this.state);
      } catch (e) {
        console.error(e);
      }
    }
  },

  subscribe(fn) {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  },

  updatesDir() {
    return PathUtils.join(PathUtils.profileDir, "painz-updates");
  },

  async fetchWithTimeout(url, opts = {}, ms = 30000) {
    const ac = new AbortController();
    const { setTimeout, clearTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");
    const t = setTimeout(() => ac.abort(), ms);
    try {
      return await fetch(url, { credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", ...opts, signal: ac.signal });
    } finally {
      clearTimeout(t);
    }
  },

  // Asks GitHub for the release list. Returns the state it ends in.
  async check({ manual = false } = {}) {
    if (this.busy) {
      return this.state;
    }
    if (["downloading", "ready"].includes(this.state.status)) {
      return this.state;
    }
    this.busy = "check";
    this.set({ status: "checking", error: null, manual });
    try {
      let res;
      try {
        res = await this.fetchWithTimeout(RELEASES_API, { headers: { Accept: "application/vnd.github+json" } });
      } catch (e) {
        throw fail("PZ-UPD-01", { detail: String(e) });
      }
      if (!res.ok) {
        throw fail("PZ-UPD-01", { detail: `HTTP ${res.status}` });
      }
      const releases = await res.json();
      Services.prefs.setIntPref(PREF_LAST, Math.floor(Date.now() / 1000));
      const platform = this.platform();
      const found = pickUpdate(releases, this.currentVersion(), { platform: platform === "linux" ? "none" : platform, channel: this.channel() });
      if (!found) {
        this.set({ status: "none", checkedAt: Date.now(), update: null });
      } else {
        this.set({ status: "available", checkedAt: Date.now(), update: found, platform });
      }
    } catch (e) {
      this.set({ status: "error", error: e.code ? e.message : ERRORS["PZ-UPD-01"], code: e.code || "PZ-UPD-01", detail: e.detail || String(e) });
    } finally {
      this.busy = null;
    }
    return this.state;
  },

  // Downloads the installer for this system and checks its SHA-256. Ends in "ready" or "error".
  async download() {
    const up = this.state.update;
    if (this.busy || this.state.status !== "available" || !up) {
      return this.state;
    }
    if (!up.asset) {
      this.set({ status: "error", code: "PZ-UPD-02", error: ERRORS["PZ-UPD-02"] });
      return this.state;
    }
    this.busy = "download";
    const dir = this.updatesDir();
    const part = PathUtils.join(dir, `${up.asset.name}.part`);
    const done = PathUtils.join(dir, up.asset.name);
    try {
      await IOUtils.makeDirectory(dir, { ignoreExisting: true });
      for (const child of await IOUtils.getChildren(dir)) {
        await IOUtils.remove(child, { recursive: true, ignoreAbsent: true });
      }
      const free = Services.dirsvc.get("ProfD", Ci.nsIFile).diskSpaceAvailable;
      if (up.asset.size && free < up.asset.size * 2) {
        throw fail("PZ-UPD-05");
      }
      // The published hash first, so a download is never kept without something to check it against.
      let expected = null;
      try {
        const s = await this.fetchWithTimeout(up.asset.sumUrl);
        expected = s.ok ? parseSha256(await s.text(), up.asset.name) : null;
      } catch (e) {}
      if (!expected) {
        throw fail("PZ-UPD-03", { detail: "the checksum file could not be read" });
      }
      this.set({ status: "downloading", progress: 0, received: 0, total: up.asset.size, error: null });
      let res;
      try {
        res = await this.fetchWithTimeout(up.asset.url, {}, 30 * 60 * 1000);
      } catch (e) {
        throw fail("PZ-UPD-03", { detail: String(e) });
      }
      if (!res.ok || !res.body) {
        throw fail("PZ-UPD-03", { detail: `HTTP ${res.status}` });
      }
      const total = Number(res.headers.get("content-length")) || up.asset.size || 0;
      const reader = res.body.getReader();
      let received = 0;
      let lastShown = 0;
      await IOUtils.write(part, new Uint8Array(0));
      for (;;) {
        const { done: end, value } = await reader.read();
        if (end) {
          break;
        }
        await IOUtils.write(part, value, { mode: "append" });
        received += value.length;
        const now = Date.now();
        if (now - lastShown > 250) {
          lastShown = now;
          this.set({ progress: total ? Math.min(99, Math.floor((received / total) * 100)) : 0, received, total });
        }
      }
      if (total && received !== total) {
        throw fail("PZ-UPD-03", { detail: `${received} of ${total} bytes` });
      }
      const got = await IOUtils.computeHexDigest(part, "sha256");
      if (got !== expected) {
        await IOUtils.remove(part, { ignoreAbsent: true });
        throw fail("PZ-UPD-04", { detail: `expected ${expected}, got ${got}` });
      }
      await IOUtils.move(part, done);
      if (this.platform() === "appimage") {
        await IOUtils.setPermissions(done, 0o755);
      }
      this.set({ status: "ready", progress: 100, file: done, sha256: got });
    } catch (e) {
      await IOUtils.remove(part, { ignoreAbsent: true }).catch(() => {});
      this.set({ status: "error", code: e.code || "PZ-UPD-03", error: e.code ? e.message : ERRORS["PZ-UPD-03"], detail: e.detail || String(e) });
    } finally {
      this.busy = null;
    }
    return this.state;
  },

  // Installs the checked download and restarts Painz. Only ever called from a person's click.
  async restartToUpdate() {
    const st = this.state;
    if (st.status !== "ready" || !st.file) {
      return st;
    }
    try {
      // Checked again just before it runs, in case the file changed on disk since the download.
      if ((await IOUtils.computeHexDigest(st.file, "sha256")) !== st.sha256) {
        await IOUtils.remove(st.file, { ignoreAbsent: true });
        throw fail("PZ-UPD-04");
      }
      const file = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
      Services.prefs.setBoolPref("browser.sessionstore.resume_session_once", true);
      Services.prefs.savePrefFile(null);
      if (this.platform() === "win") {
        file.initWithPath(st.file);
        const proc = Cc["@mozilla.org/process/util;1"].createInstance(Ci.nsIProcess);
        proc.init(file);
        proc.runwAsync(["/silent", "/update"], 2);
      } else if (this.platform() === "appimage") {
        const target = Services.env.get("APPIMAGE");
        const staged = `${target}.new`;
        await IOUtils.copy(st.file, staged);
        await IOUtils.setPermissions(staged, 0o755);
        await IOUtils.move(staged, target);
        file.initWithPath(target);
        const proc = Cc["@mozilla.org/process/util;1"].createInstance(Ci.nsIProcess);
        proc.init(file);
        // Started a few seconds later by the shell, once this copy has closed.
        const sh = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
        sh.initWithPath("/bin/sh");
        const later = Cc["@mozilla.org/process/util;1"].createInstance(Ci.nsIProcess);
        later.init(sh);
        later.runAsync(["-c", `sleep 3; exec "$0"`, target], 3);
      } else {
        return st;
      }
      Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit);
    } catch (e) {
      Services.prefs.clearUserPref("browser.sessionstore.resume_session_once");
      this.set({ status: "error", code: e.code || "PZ-UPD-06", error: e.code ? e.message : ERRORS["PZ-UPD-06"], detail: e.detail || String(e) });
    }
    return this.state;
  },

  // The daily check. Called once at startup; it looks again every hour whether a day has passed.
  init() {
    if (this.timer) {
      return;
    }
    const { setInterval, setTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");
    const tick = async () => {
      const due = checkDue({
        auto: Services.prefs.getBoolPref(PREF_AUTO, true),
        firstRunDone: Services.prefs.getBoolPref("painz.firstrun.done", false),
        lastCheck: Services.prefs.getIntPref(PREF_LAST, 0) * 1000,
        now: Date.now(),
      });
      if (!due || Services.io.offline) {
        return;
      }
      const st = await this.check();
      // The download happens on its own; installing never does.
      if (st.status === "available" && st.update?.asset && this.platform() !== "linux") {
        await this.download();
      }
    };
    setTimeout(tick, 90 * 1000);
    this.timer = setInterval(tick, 60 * 60 * 1000);
  },
};
