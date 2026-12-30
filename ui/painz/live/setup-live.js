'use strict';
/* Painz setup page, live mode. The page itself is the design in design/prototype/setup.html, copied here by
   scripts/make-setup-page.py. This file replaces the demo behaviour with the real engine (PainzSetup.sys.mjs).
   Rule from design/WORDING.md: the page shows only what the engine measured. Nothing is filled in ahead of time. */

const { PainzSetup } = ChromeUtils.importESModule("resource:///modules/painz/PainzSetup.sys.mjs");
const { compareVersions } = ChromeUtils.importESModule("resource:///modules/painz/PainzUpdate.sys.mjs");
const PAINZ_VERSION = Services.prefs.getStringPref('painz.version', Services.appinfo.version);

const LIVE = {
  version: PAINZ_VERSION + (PAINZ_VERSION.includes('-') ? ' (pre-release)' : ''),
  vshort: PAINZ_VERSION,
  installed: '',
  base: 'ESR ' + Services.appinfo.platformVersion,
  errFrom: 'inst',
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
  if (/PZ-WRITE/.test(code)) { ERRS.write.det = [String(res.detail || '').slice(0, 160)]; }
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
  // A fresh install uses the options on screen. An update shows no options, so it keeps what the install had.
  const opts = sel === 'up' ? {} : { desktopShortcut: !!KEYS.opt.desk, startWithWindows: !!KEYS.opt.start, tor: !!KEYS.opt.onion, makeDefault: !!KEYS.opt.def };
  const res = await PainzSetup.install({
    dest: KEYS.path, ...opts,
    onProgress: p => setProgress(sel, p.step === 'verify' ? Math.round((p.done / Math.max(1, p.total)) * 40) : 60, p.step === 'verify' ? 'Checking every file' : 'Copying the files'),
  });
  LIVE.result = res;
  for (const s of res.steps || []) {
    log(s.error ? `${s.step}: ${s.error}` : `${s.step}: ${s.bad ? s.bad + ' differ' : 'ok'} (${s.checked ?? ''} checked)`);
  }
  if (res.exit !== 0) { LIVE.errFrom = sel === 'up' ? 'upd' : 'inst'; KEYS.flow = 'err'; KEYS.err = mapError(res); render(); return; }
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
  // Error screens: the live setup offers only what it can really do. It can not close Painz for you or go back a
  // version, so those buttons say what to do instead.
  ERRS.use.p = 'Close setup'; ERRS.use.todo = ['Close every Painz window, then choose Try again. Your profile is not touched.'];
  ERRS.use.det = ['The install folder could not be moved aside, so nothing was replaced.'];
  ERRS.newer.s = '';
  // Copy buttons copy the real text before the page says "Copied". Runs first (capture), and says so when it fails.
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act=copy]'); if (!b) return;
    const head = [`Painz ${LIVE.version}`, `Built on Firefox ESR ${Services.appinfo.version}`, `Windows ${Services.sysinfo.getProperty('version')}`, `Folder: ${KEYS.path}`];
    let body = [];
    if (b.dataset.what === 'report') body = DOC.map(r => `${r[2][0] === 'ok' ? 'ok  ' : 'NEED'} ${r[0]}${r[2][2] ? ': ' + r[2][2] : ''}`);
    else if (b.dataset.what === 'details') { const er = ERRS[KEYS.err] || {}; body = [`Code ${er.code}`, er.t || '', er.what || '', ...(er.det || [])]; }
    else if (b.dataset.what === 'receipt') { const r = LIVE.result || {}; body = [`Removed: ${(r.removed || []).length}`, ...(r.removed || []), `Still there: ${(r.left || []).length}`, ...(r.left || [])]; }
    try {
      Cc['@mozilla.org/widget/clipboardhelper;1'].getService(Ci.nsIClipboardHelper).copyString([...head, '', ...body].join('\n'));
    } catch (err) {
      e.stopImmediatePropagation(); b.textContent = 'Could not copy';
    }
  }, true);
  // Doctor's "Report a problem": the issue form opens in the default browser. Nothing from the report goes into the
  // address; the person pastes the report they copied, and sees all of it first.
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-act=report]'); if (!r) return;
    Cc['@mozilla.org/uriloader/external-protocol-service;1'].getService(Ci.nsIExternalProtocolService)
      .loadURI(Services.io.newURI('https://github.com/p4inz-code/painz-browser/issues/new?template=beta_bug.yml'));
  });
  document.addEventListener('click', e => {
    if (KEYS.flow !== 'err') return;
    const b = e.target.closest('.foot .btn'); if (!b || b.dataset.act) return;
    const label = b.textContent.trim();
    if (/^(Close|Close setup|Keep the newer version)$/.test(label)) { window.close(); return; }
    if (label === 'Open the releases page') {
      Cc['@mozilla.org/uriloader/external-protocol-service;1'].getService(Ci.nsIExternalProtocolService)
        .loadURI(Services.io.newURI('https://github.com/p4inz-code/painz-browser/releases'));
      return;
    }
    if (/^(Try again|Choose another drive|Choose another folder)$/.test(label)) {
      if (LIVE.errFrom === 'upd' && label === 'Try again') { KEYS.flow = 'upd'; KEYS.u = 0; }
      else { KEYS.flow = 'inst'; KEYS.i = 2; }
      render();
    }
  });
  // Drag the window by its drawn title bar.
  dragWindow('.tbar');
  const st = document.createElement('style');
  // The design fills the window exactly. Dragging is done by dragWindow (shim.js), because Windows ignores the
  // -moz-window-dragging rule in a window that has no title bar of its own.
  st.textContent = 'html,body{height:100%;overflow:hidden}.stage{height:100%;padding:0;display:block}.win,.win.wide{width:100%;height:100%;min-height:0;filter:none!important}';
  document.head.appendChild(st);
  loadFileSystem().then(async () => {
    // Run from an installed copy: Manage. A setup that is newer than the installed Painz: Update, wherever Painz is
    // installed (the folder comes from its uninstall entry). Anything else installed: Manage. Nothing installed: Install.
    let rec = await PainzSetup.readRecord(PainzSetup.appDir).catch(() => null);
    if (rec) { KEYS.path = PainzSetup.appDir; KEYS.flow = 'man'; render(); return; }
    rec = await PainzSetup.readRecord(PainzSetup.defaultDest).catch(() => null);
    if (rec) {
      KEYS.path = rec.dest; LIVE.installed = rec.version;
      KEYS.flow = compareVersions(LIVE.vshort, rec.version) > 0 ? 'upd' : 'man'; KEYS.u = 0;
      render(); return;
    }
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
    // Not waited for: it only colours Firefox's own pages, and the window already has its colours.
    if (a) { a.enable().catch(e => console.error(e)); done.push('theme'); }
    // The window's colours come from Painz's own theme engine (as in Settings), so the choice is set there too.
    const { PainzTheme, PRESETS } = ChromeUtils.importESModule('resource:///modules/painz/PainzTheme.sys.mjs');
    if (P.look in PRESETS) { PainzTheme.set({ preset: P.look, accent: null, pal: {} }); done.push('palette'); }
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
  // Finished is written first and to disk at once. The import then runs on its own (PainzFirstRun.sys.mjs), so closing
  // Painz in the middle of it never brings this page back.
  Services.prefs.setBoolPref('painz.firstrun.done', true);
  Services.prefs.savePrefFile(null);
  if (P.imp && P.imp !== 'none') {
    ChromeUtils.importESModule('resource:///modules/painz/PainzFirstRun.sys.mjs').PainzFirstRun.importFrom(P.imp);
    done.push('import');
  }
  return done;
}

// The look and the tab layout show in the real window as they are picked, before anything is finished.
function previewChoice(group, value) {
  if (group === 'look') {
    const { PainzTheme, PRESETS } = ChromeUtils.importESModule('resource:///modules/painz/PainzTheme.sys.mjs');
    if (value in PRESETS) PainzTheme.set({ preset: value, accent: null, cut: null, pal: {} });
  } else if (group === 'layout') {
    Services.prefs.setBoolPref('sidebar.revamp', true);
    Services.prefs.setBoolPref('sidebar.verticalTabs', value === 'vertical');
  }
}
document.addEventListener('click', e => {
  if (KEYS.flow !== 'first') return;
  const b = e.target.closest('[data-pick]'); if (!b) return;
  try { previewChoice(b.dataset.pick, b.dataset.v); } catch (ex) { console.error(ex); }
});

let applyingFirstRun = false;
document.addEventListener('click', e => {
  if (KEYS.flow !== 'first') return;
  const b = e.target.closest('[data-go=restart]'); if (!b) return;
  e.stopImmediatePropagation();
  if (applyingFirstRun) return; // one press only: a second one would import everything twice
  applyingFirstRun = true;
  b.setAttribute('aria-disabled', 'true');
  b.textContent = 'Applying your choices';
  applyFirstRun(KEYS.pick).then(() => {
    const start = 'chrome://browser/content/painz/start.html';
    try { // the new tab Painz opened behind the welcome page is not needed: this tab becomes the new tab
      const g = window.browsingContext.topChromeWindow.gBrowser, here = g.getTabForBrowser(window.browsingContext.top.embedderElement);
      for (const tab of [...g.tabs]) if (tab !== here && !tab.pinned && tab.linkedBrowser.currentURI?.spec === start) g.removeTab(tab);
    } catch (ex) { console.error(ex); }
    location.replace(start); // not href: Back would open the welcome page again
  });
}, true);

const _bootLive = bootLive;
bootLive = function () {
  if (new URLSearchParams(location.search).get('flow') === 'first') {
    const st = document.createElement('style');
    // The welcome fills its tab. The step scrolls when the window is short, and the buttons always stay in view.
    st.textContent = '.tbar{display:none!important}html,body{height:100%;overflow:hidden}body{background:var(--bg)}' +
      '.stage{height:100%;padding:0;display:block}.win.wide{width:100%;height:100%;min-height:0;filter:none;clip-path:none;background:none}.win.wide::before{display:none}';
    document.head.appendChild(st);
    document.title = 'Welcome to Painz';
    ChromeUtils.importESModule('resource:///modules/painz/PainzTheme.sys.mjs').PainzTheme.applyToPage(document);
    KEYS.flow = 'first'; KEYS.f = 0; render();
    return;
  }
  _bootLive();
};
