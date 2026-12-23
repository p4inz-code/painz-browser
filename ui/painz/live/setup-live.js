'use strict';
/* Painz setup page, live mode. The page itself is the design in design/prototype/setup.html, copied here by
   scripts/make-setup-page.py. This file replaces the demo behaviour with the real engine (PainzSetup.sys.mjs).
   Rule from design/WORDING.md: the page shows only what the engine measured. Nothing is filled in ahead of time. */

const { PainzSetup } = ChromeUtils.importESModule("resource:///modules/painz/PainzSetup.sys.mjs");

const LIVE = {
  version: Services.appinfo.version + ' (pre-release)',
  vshort: Services.appinfo.version,
  os: 'Checking', space: 'Checking', files: 'Checking',
  result: null,
};

const MB = 1024 * 1024;
const fileOf = p => { const f = Cc['@mozilla.org/file/local;1'].createInstance(Ci.nsIFile); f.initWithPath(p); return f; };
const drives = () => 'CDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(l => l + ':\\').filter(d => { try { return fileOf(d).exists(); } catch (e) { return false; } });

async function listDirs(path) {
  try {
    const out = [];
    for (const c of await IOUtils.getChildren(path)) {
      try { if ((await IOUtils.stat(c)).type === 'directory') out.push(PathUtils.filename(c)); } catch (e) {}
    }
    return out.sort((a, b) => a.localeCompare(b)).slice(0, 60);
  } catch (e) { return []; }
}

// Real drives, real folders, real free space. The demo's fake file system is replaced before the first screen.
async function loadFileSystem() {
  const ds = drives();
  FS['This PC'] = ds;
  for (const d of ds) {
    try { FREE[d.slice(0, 2)] = Math.floor(fileOf(d).diskSpaceAvailable / MB); } catch (e) {}
    FS[d] = await listDirs(d);
  }
  const home = Services.dirsvc.get('Home', Ci.nsIFile).path;
  const local = PainzSetup.defaultDest;
  for (const p of [home, PathUtils.parent(local), PathUtils.parent(PathUtils.parent(local))]) {
    const parts = []; let cur = p;
    while (cur && !FS[cur]) { FS[cur] = await listDirs(cur); parts.push(cur); const up = PathUtils.parent(cur); if (!up || up === cur) break; cur = up; }
  }
}

function mapError(res) {
  const code = res.error || '';
  if (/^PZ-SPACE/.test(code)) { ERRS.disk.what = `Painz needs ${res.neededMB} MB free and the drive has less.`; ERRS.disk.code = code; ERRS.disk.det = [`Needed: ${res.neededMB} MB`]; return 'disk'; }
  if (/PZ-HASH/.test(code)) return 'bad';
  if (/PZ-NEWER/.test(code)) { ERRS.newer.what = `You have ${res.installed} and this setup is ${LIVE.vshort}. Installing it would take you back a version.`; return 'newer'; }
  if (/PZ-BUSY/.test(code)) return 'use';
  return 'write';
}

async function realWelcome() {
  KEYS.checks = 0; LIVE.os = LIVE.space = LIVE.files = 'Checking'; render(true);
  try {
    const ver = Services.sysinfo.getProperty('version');
    LIVE.os = `Windows ${ver}`;
    KEYS.checks = 1; render(true);
    const free = FREE[drive(KEYS.path)];
    LIVE.space = free === undefined ? 'Not measured' : `${drive(KEYS.path)} has ${Math.floor(free / 1000)} GB free`;
    KEYS.checks = 2; render(true);
    const v = await PainzSetup.verify(PainzSetup.appDir);
    if (!v.listed) { LIVE.files = 'No checksum list found'; KEYS.checks = 3; KEYS.flow = 'err'; KEYS.err = 'bad'; render(); return; }
    if (v.bad.length) { LIVE.files = `${v.bad.length} of ${v.checked} differ`; KEYS.checks = 3; KEYS.flow = 'err'; KEYS.err = 'bad'; render(); return; }
    LIVE.files = `All ${v.checked} match their SHA-256`;
    KEYS.checks = 3; render(true);
  } catch (e) { console.error(e); KEYS.flow = 'err'; KEYS.err = 'write'; render(); }
}

function setProgress(sel, pct, text) {
  KEYS.pct = pct;
  const f = $('#' + sel); if (f) { f.style.strokeDashoffset = 1 - pct / 100; f.parentNode.setAttribute('aria-valuenow', pct); }
  const t = $('#' + sel + 't'); if (t) t.textContent = pct + '%';
  if (text) { const s = $('#' + sel + 'f') || $('#uns'); if (s) s.textContent = text; }
}

async function realInstall(sel, done) {
  KEYS.pct = 0; logs = [];
  const log = l => { logs.push(l); const lg = $('#lg'); if (lg) lg.innerHTML = logs.slice(-5).map(x => `<div class="${/ok/.test(x) ? 'ok' : ''}">${esc(x)}</div>`).join(''); };
  const res = await PainzSetup.install({
    dest: KEYS.path, desktopShortcut: !!KEYS.opt.desk,
    onProgress: p => setProgress(sel, p.step === 'verify' ? Math.round((p.done / Math.max(1, p.total)) * 40) : 60, p.step === 'verify' ? 'Checking every file' : 'Copying the files'),
  });
  LIVE.result = res;
  for (const s of res.steps || []) {
    log(s.error ? `${s.step}: ${s.error}` : `${s.step}: ${s.bad ? s.bad + ' differ' : 'ok'} (${s.checked ?? ''} checked)`);
  }
  if (res.exit !== 0) { KEYS.flow = 'err'; KEYS.err = mapError(res); render(); return; }
  setProgress(sel, 100); log('Install record written: ok'); done();
}

async function realUninstall(done) {
  KEYS.pct = 0; setProgress('un', 30, 'Removing, in order: files, shortcuts, registry, cache and temp');
  const data = KEYS.mode === 'all' ? 'all' : 'keep';
  const res = await PainzSetup.uninstall({ dest: KEYS.path, data });
  LIVE.result = res; setProgress('un', 100, 'Looking again at each place');
  if (res.exit !== 0) { KEYS.flow = 'err'; KEYS.err = 'write'; render(); return; }
  done();
}

async function realDoctor() {
  const res = await PainzSetup.doctor({ dest: KEYS.path });
  DOC.length = 0;
  const names = { record: ['Install record', 'The list of what setup installed is present and readable.'], files: ['Program files', 'Every file is compared with its published SHA-256.'], 'uninstall entry': ['Uninstall entry', 'The entry in Apps and features points to this folder.'] };
  for (const c of res.checks) {
    const n = names[c.id] || [c.id.replace('shortcut ', 'Shortcut: '), 'The shortcut file exists.'];
    DOC.push([n[0], n[1], [c.ok ? 'ok' : 'need', c.ok ? 'Matches' : 'Needs you', c.ok ? '' : (c.bad && c.bad.length ? `Differs: ${c.bad.join(', ')}` : (c.note || 'Not found.'))]]);
  }
  return res;
}

function bootLive() {
  // The demo's top tabs and its "example" labels are not part of the real window.
  KEYS.path = PainzSetup.defaultDest;
  runTimer = (sel, done) => { clearInterval(timer); if (sel === 'ip' || sel === 'up') realInstall(sel, done); else if (sel === 'un') realUninstall(done); };
  startWelcome = realWelcome;
  runDoctor = async function () {
    KEYS.doc = { s: 1, i: 0 }; render();
    await realDoctor();
    for (let i = 1; i <= DOC.length; i++) { KEYS.doc.i = i; render(true); await new Promise(r => setTimeout(r, 160)); }
    KEYS.doc.s = 2; render(true);
  };
  // Window buttons.
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act=min],[data-act=close]'); if (!b) return;
    if (b.dataset.act === 'min') window.minimize(); else window.close();
  });
  // Drag the window by its drawn title bar.
  const st = document.createElement('style');
  st.textContent = '.tbar{-moz-window-dragging:drag}.tbar button{-moz-window-dragging:no-drag}html,body{overflow:hidden}.stage{padding:0;place-items:start}.win{filter:none!important}';
  document.head.appendChild(st);
  loadFileSystem().then(async () => {
    // Run from an installed copy, or with an install at the default place: show Manage. Otherwise: the installer.
    let rec = await PainzSetup.readRecord(PainzSetup.appDir).catch(() => null);
    if (rec) { KEYS.path = PainzSetup.appDir; } else { rec = await PainzSetup.readRecord(PainzSetup.defaultDest).catch(() => null); if (rec) KEYS.path = rec.dest; }
    if (rec) { KEYS.flow = 'man'; render(); return; }
    render(); realWelcome();
  });
}

/* ---------- first run: the same page, opened in a browser tab (design/prototype/setup.html, flow "first") ---------- */
const FIRST_THEMES = { painz: 'painz-painz', paper: 'painz-paper', mocha: 'painz-mocha', nord: 'painz-nord' };

async function applyFirstRun(P) {
  const { LEVELS } = ChromeUtils.importESModule('resource:///modules/painz/PainzShield.sys.mjs');
  const done = [];
  try { // privacy level: the global fingerprinting setting, standard is the default
    Services.prefs.setStringPref('privacy.fingerprintingProtection.overrides', P.priv === 'standard' ? '' : LEVELS[P.priv] || '');
    done.push('privacy');
  } catch (e) { console.error(e); }
  try { // look: one of the built-in Painz themes
    const { AddonManager } = ChromeUtils.importESModule('resource://gre/modules/AddonManager.sys.mjs');
    const a = await AddonManager.getAddonByID(`${FIRST_THEMES[P.look] || 'painz-painz'}@themes.p4inz.org`);
    if (a) { await a.enable(); done.push('theme'); }
  } catch (e) { console.error(e); }
  try { // tab layout
    Services.prefs.setBoolPref('sidebar.revamp', true);
    Services.prefs.setBoolPref('sidebar.verticalTabs', P.layout === 'vertical');
    done.push('tabs');
  } catch (e) { console.error(e); }
  try { // search engine
    const { SearchService } = ChromeUtils.importESModule("moz-src:///toolkit/components/search/SearchService.sys.mjs");
    await SearchService.init();
    const eng = SearchService.getEngineByName(P.eng);
    if (eng) { await SearchService.setDefault(eng, Ci.nsISearchService.CHANGE_REASON_USER); done.push('search'); }
  } catch (e) { console.error(e); }
  if (P.imp && P.imp !== 'none') { // import: bookmarks, history and logins only. Cookies never, as the page says.
    try {
      const { MigrationUtils } = ChromeUtils.importESModule('resource:///modules/MigrationUtils.sys.mjs');
      const m = await MigrationUtils.getMigrator(P.imp);
      if (!m) {
        console.warn(`Painz first run: no ${P.imp} data was found on this computer, so nothing was imported.`);
      } else {
        const profiles = (await m.getSourceProfiles()) || [];
        const profile = profiles[0] || null;
        const T = MigrationUtils.resourceTypes;
        const items = (T.BOOKMARKS | T.HISTORY | T.PASSWORDS) & (await m.getMigrateData(profile));
        if (items) { await m.migrate(items, false, profile); done.push('import'); }
      }
    } catch (e) { console.error('Painz first run: the import did not finish.', e); }
  }
  Services.prefs.setBoolPref('painz.firstrun.done', true);
  return done;
}

let applyingFirstRun = false;
document.addEventListener('click', e => {
  if (KEYS.flow !== 'first') return;
  const b = e.target.closest('[data-go=restart]'); if (!b) return;
  e.stopImmediatePropagation();
  if (applyingFirstRun) return; // one press only: a second one would import everything twice
  applyingFirstRun = true;
  b.setAttribute('aria-disabled', 'true');
  b.textContent = KEYS.pick && KEYS.pick.imp && KEYS.pick.imp !== 'none' ? 'Importing, this can take a minute' : 'Applying your choices';
  applyFirstRun(KEYS.pick).then(() => { location.href = 'chrome://browser/content/painz/start.html'; });
}, true);

const _bootLive = bootLive;
bootLive = function () {
  if (new URLSearchParams(location.search).get('flow') === 'first') {
    const st = document.createElement('style');
    st.textContent = '.tbar{display:none!important}html,body{overflow:auto}';
    document.head.appendChild(st);
    KEYS.flow = 'first'; KEYS.f = 0; render();
    return;
  }
  _bootLive();
};
