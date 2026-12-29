'use strict';
/* Painz prototype: the screens a real browser cannot ship without.
   Loaded after app.js. It extends the prototype by wrapping app.js functions, so app.js stays readable.
   Adds: downloads, find in page, bookmarks (+bar), history, tab search, tab drag + hover preview,
   permission prompts, HTTPS / blocked / offline / certificate / crash pages, passwords, import. */

Object.assign(P, {
  star: 'M12 3l2.6 6 6.4.6-4.8 4.3 1.5 6.3L12 17l-5.7 3.2 1.5-6.3L3 9.6l6.4-.6z', clock: 'M9 3h6l5 5v8l-5 5H9l-5-5V8zM12 8v4l3 2', key: 'M7 14a4 4 0 1 1 3.5-6H21v3h-3v3h-3v-3h-4.5A4 4 0 0 1 7 14z',
  folder: 'M3 6h7l2 2h9v11H3z', copy: 'M8 8h12v12H8zM4 4h12v3M4 4v12h3', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6M14 11v6', file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  warn: 'M12 3l10 18H2zM12 10v5M12 18v.01', wifioff: 'M3 3l18 18M5 12a10 10 0 0 1 4-2.4M8 15a6 6 0 0 1 3-1.6M12 19h.01M15 11a10 10 0 0 1 4 1', bell: 'M6 17V11l2-5h8l2 5v6zM4 17h16M10 20h4',
  cam: 'M3 7h12v10H3zM15 11l6-3v8l-6-3', pin2: 'M12 21l-6-9V6l6-3 6 3v6z', tabs: 'M3 6h8v4H3zM13 6h8v4h-8zM3 12h18v7H3z', up: 'M6 15l6-6 6 6', open: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', shield2: 'M12 3l8 3v7l-8 8-8-8V6zM9 12l2 2 4-4'
});

/* ---------- state ---------- */
if (S.bmbar === undefined) S.bmbar = true;
let dlid = 2, dls = [{ id: 1, name: 'bike-lanes-report.pdf', size: '2.4 MB', pct: 100, state: 'done', from: 'daily-planet.example' }, { id: 2, name: 'openwiki-bicycle.epub', size: '8.1 MB', pct: 100, state: 'done', from: 'wiki.example' }];
let bms = [{ url: 'https://wiki.example/', title: 'Open Wiki: Bicycle' }, { url: 'https://daily-planet.example/', title: 'Daily Planet' }, { url: 'https://shop.example/', title: 'Corner Shop' }];
let logins = [{ id: 1, site: 'wiki.example', user: 'atharva', pw: 'tr0ub4dor&3', reuse: false }, { id: 2, site: 'shop.example', user: 'atharva@example.org', pw: 'hunter2hunter2', reuse: true }, { id: 3, site: 'bank.example', user: '4471 9023', pw: 'summer2020', reuse: true }];
let unlocked = false, shown = {}, imp = { src: 'chrome', bm: true, hist: true, pw: true, state: 'idle', pct: 0 };
const allowHttp = new Set(), perms = {}, ignoredBlock = new Set();
const dlCount = () => dls.filter(d => d.state === 'run').length;
const urlParams = u => new URLSearchParams((u.split('?')[1] || '').split('#')[0]);
const hostOf = u => info(u).host;
const favFor = (url, title) => favHTML({ url, title });
const isBm = u => bms.some(b => b.url === u);

/* ---------- titles and pages ---------- */
const _titleFor = titleFor;
titleFor = function (url) {
  const i = info(url);
  if (i.internal) { const m = { downloads: 'Downloads', history: 'History', bookmarks: 'Bookmarks', passwords: 'Passwords', import: 'Import data', errors: 'Error pages', error: { https: 'Not secure', blocked: 'Blocked', offline: 'No connection', cert: 'Not private', crash: 'Tab crashed' }[urlParams(url).get('kind')] || 'Problem' }; if (m[i.host]) return m[i.host]; }
  return _titleFor(url);
};
const _pageHTML = pageHTML;
pageHTML = function (w, t) {
  const i = info(t.url);
  if (i.internal && PAGES[i.host]) return PAGES[i.host](w, t);
  if (!i.internal) {
    if (/^http:/.test(t.url) && !i.host.endsWith('.onion') && S.https && !allowHttp.has(i.host)) return errPage('https', i.host);
    if (i.host === 'malware.example' && !ignoredBlock.has(i.host)) return errPage('blocked', i.host);
    if (i.host === 'offline.example') return errPage('offline', i.host);
    if (i.host === 'badcert.example') return errPage('cert', i.host);
  }
  let h = _pageHTML(w, t);
  if (!i.internal && SITES[i.host]) h = h.replace('<div class="wrap">', '<div class="wrap">' + demoLinks(i.host));
  if (i.internal && i.host === 'settings') h = h.replace('<button class="btn">Manage passwords</button>', '<button class="btn" data-nav="painz://passwords">Manage passwords</button>').replace(/<button class="btn">(<svg.*?<\/svg> )?Import…<\/button>/, '<button class="btn" data-nav="painz://import">Import…</button>');
  return h;
};
function demoLinks(host) {
  const L = { 'daily-planet.example': [['perm', 'notifications', 'Get breaking-news alerts']], 'wiki.example': [['perm', 'location', 'Show bike shops near me']], 'shop.example': [['dl-start', '', 'Download the price list (PDF, 2.4 MB)'], ['perm', 'camera', 'Try a helmet with your camera']] }[host];
  return L ? `<p class="demo">${L.map(l => `<a href="#" data-action="${l[0]}" data-kind="${l[1]}">${l[2]}</a>`).join(' · ')}</p>` : '';
}

/* ---------- error and warning pages (one layout, five states) ---------- */
const disc = (id, body, label = 'Advanced') => `<div class="disc"><button type="button" class="btn sm" data-action="disc" data-id="${id}" aria-expanded="false" aria-controls="${id}">${label} ${ico('chev', 'sm')}</button><div class="discbody" id="${id}" hidden>${body}</div></div>`;
function errPage(kind, host) {
  const E = {
    https: { ic: 'lock', tone: 'warn', h: 'Secure connection not available', p: `<b>${esc(host)}</b> doesn't support HTTPS. Anything you send there, such as a password, could be read by other people on your network.`, main: ['Go back', 'back'], adv: `<p>Painz opens only encrypted sites unless you allow otherwise. You can turn this off in Settings, Privacy.</p><button class="btn danger" data-action="allowhttp" data-host="${esc(host)}">Continue to site (not secure)</button>` },
    blocked: { ic: 'warn', tone: 'danger', h: 'Dangerous site blocked', p: `<b>${esc(host)}</b> is on a list of sites that steal passwords or install harmful software. This was checked on your device.`, main: ['Go back to safety', 'back'], adv: `<p>The match came from a list stored on your device. If you trust this site, you can continue, at your own risk.</p><button class="btn danger" data-action="ignoreblock" data-host="${esc(host)}">Ignore the risk and continue</button>` },
    offline: { ic: 'wifioff', tone: 'info', h: 'No internet connection', p: `Painz can't reach <b>${esc(host)}</b>. Your device appears to be offline.`, main: ['Try again', 'reload'], adv: `<p>Things to check: your network cable or Wi-Fi, your router, and any proxy or VPN set in Settings, Network.</p>` },
    cert: { ic: 'lock', tone: 'danger', h: "Your connection isn't private", p: `Someone may be trying to impersonate <b>${esc(host)}</b>. Its security certificate is not valid.`, main: ['Go back to safety', 'back'], adv: `<p class="mono">Error: CERT_AUTHORITY_INVALID<br>The certificate was issued by an unknown authority.</p><button class="btn danger" data-action="allowhttp" data-host="${esc(host)}">Accept the risk and continue</button>` },
    crash: { ic: 'warn', tone: 'info', h: 'This tab crashed', p: 'Something went wrong while showing this page. The rest of Painz is fine.', main: ['Reload tab', 'reload'], adv: `<p>A crash report is never sent automatically. If you choose to send one, it contains the crash location and your Painz version, and nothing about the pages you visited.</p><button class="btn">Review and send a report…</button>` }
  }[kind];
  return `<div class="errpg ${E.tone}"><div class="eic">${ico(E.ic)}</div><h1>${E.h}</h1><p>${E.p}</p><div class="eact"><button class="btn primary" data-action="${E.main[1]}">${E.main[0]}</button>${disc('d-' + kind, E.adv)}</div></div>`;
}

/* ---------- internal pages ---------- */
const row = (inner, cls = '') => `<div class="lrow ${cls}">${inner}</div>`;
const iconBtn = (action, icon, label, extra = '') => `<button type="button" class="tb sm" data-action="${action}" aria-label="${esc(label)}" data-tip="${esc(label)}" ${extra}>${ico(icon, 'sm')}</button>`;
const pageShell = (title, sub, body) => `<div class="mgr"><h1>${title}</h1><p class="muted">${sub}</p>${body}</div>`;
const finder = (id, ph) => `<div class="field edge" style="max-width:420px;margin:12px 0 6px"><input data-filter="${id}" placeholder="${ph}" aria-label="${ph}"></div>`;
const PAGES = {
  downloads: () => pageShell('Downloads', 'Files you saved. They stay on this device.', `<div class="setrow"><div class="l"><b>Ask where to save each file</b><span>Otherwise files go to your Downloads folder.</span></div>${swBtn('dlask', 'Ask where to save each file', S.dlask)}</div>
    <p><button class="btn sm" data-action="dl-start">${ico('dl', 'sm')} Simulate a download</button> <button class="btn sm" data-action="dl-clear" ${dls.some(d => d.state === 'done') ? '' : 'disabled'}>Clear finished</button></p>
    <div class="list">${dls.map(dlRow).join('') || '<p class="muted">No downloads yet.</p>'}</div>`),
  bookmarks: () => pageShell('Bookmarks', `${bms.length} saved. Press the star in the address bar to add the current page.`, `${swRowS('bmbar', 'Show the bookmarks bar', 'A row of your bookmarks under the toolbar.')}${finder('bm', 'Search bookmarks')}<div class="list" id="bmlist">${bms.map(b => row(`${favFor(b.url, b.title)}<span class="grow"><a href="#" data-nav="${esc(b.url)}">${esc(b.title)}</a><br><small class="muted">${esc(b.url.replace(/^https?:\/\//, ''))}</small></span>${iconBtn('bm-del', 'trash', 'Delete bookmark', 'data-url="' + esc(b.url) + '"')}`)).join('') || '<p class="muted">No bookmarks yet.</p>'}</div>`),
  history: (w) => pageShell('History', w.kind === 'tor' ? 'Tor windows keep no history.' : 'Pages you visited on this device. Burn erases it all at once.', w.kind === 'tor' ? '' : `${finder('hist', 'Search history')}<p><button class="btn sm danger" data-action="hist-clear" ${hist.length ? '' : 'disabled'}>Clear history…</button></p><div class="list"><div class="micro">Today</div>${hist.map(h => row(`${favFor(h.url, h.title)}<span class="grow"><a href="#" data-nav="${esc(h.url)}">${esc(h.title)}</a><br><small class="muted">${esc(h.url.replace(/^https?:\/\//, ''))}</small></span>${iconBtn('hist-del', 'x', 'Remove from history', 'data-url="' + esc(h.url) + '"')}`)).join('') || '<p class="muted">Nothing here.</p>'}</div>`),
  passwords: () => unlocked ? pageShell('Passwords', 'Stored on this device and encrypted with your master password.', `<div class="card" style="margin-top:14px"><h3>Health check</h3><p>Checked on your device. Nothing is sent anywhere.</p><div class="setrow"><div class="l"><b>${logins.filter(l => l.reuse).length} reused passwords</b><span>Using one password on many sites puts all of them at risk.</span></div><span class="ratio bad">${ico('warn', 'sm')} Fix</span></div></div>${finder('pw', 'Search logins')}
    <div class="list">${logins.map(l => row(`${favFor('https://' + l.site + '/', l.site)}<span class="grow"><b>${esc(l.site)}</b><br><small class="muted">${esc(l.user)}</small></span><span class="mono pwv">${shown[l.id] ? esc(l.pw) : '••••••••••'}</span>${iconBtn('pw-show', 'eye', shown[l.id] ? 'Hide password' : 'Show password', 'data-id="' + l.id + '"')}${iconBtn('pw-copy', 'copy', 'Copy password', 'data-id="' + l.id + '"')}${iconBtn('pw-del', 'trash', 'Delete login', 'data-id="' + l.id + '"')}`)).join('')}</div>
    <form class="srow" data-form="login"><span class="field edge grow"><input name="site" placeholder="Website" aria-label="Website" data-req></span><span class="field edge grow"><input name="user" placeholder="Username" aria-label="Username" data-req></span><span class="field edge grow"><input name="pw" type="password" placeholder="Password" aria-label="Password" data-req></span><button class="btn sm primary" type="submit">Add</button></form>
    <p><button class="btn sm" data-action="pw-lock">${ico('lock', 'sm')} Lock now</button></p>`)
    : `<div class="err"><div class="big">${ico('key')}</div><h1>Passwords are locked</h1><p class="muted">Enter your master password to see saved logins. (Prototype: any text works.)</p><form data-form="unlock" style="display:flex;gap:8px;justify-content:center;margin-top:14px"><span class="field edge"><input type="password" name="m" placeholder="Master password" aria-label="Master password" data-req></span><button class="btn primary" type="submit">Unlock</button></form></div>`,
  import: () => pageShell('Import data', 'Bring your things from another browser. Everything is read on this device and never uploaded.', importBody()),
  errors: () => pageShell('Error and warning pages', 'Design review gallery: every state a real browser has to show.', `<div class="gal">${[['https', 'http://shop.example/', 'Not secure (HTTPS-only)'], ['blocked', 'https://malware.example/', 'Dangerous site blocked'], ['offline', 'https://offline.example/', 'No internet'], ['cert', 'https://badcert.example/', 'Certificate error'], ['crash', 'painz://error?kind=crash', 'Tab crashed'], ['404', 'https://nothing.example/', 'Page not found']].map(g => `<a class="gcard edge" href="#" data-nav="${g[1]}"><b>${g[2]}</b><span class="muted mono">${esc(g[1].replace(/^https?:\/\//, ''))}</span></a>`).join('')}</div>`),
  error: (w, t) => `<div class="site-less">${errPage(urlParams(t.url).get('kind') || 'crash', urlParams(t.url).get('host') || 'this page')}</div>`
};
const swRowS = (k, l, d) => `<div class="setrow"><div class="l"><b>${l}</b><span>${d}</span></div>${swBtn(k, l, S[k])}</div>`;
function dlRow(d) {
  const run = d.state === 'run';
  return row(`<span class="fic">${ico('file')}</span><span class="grow"><b>${esc(d.name)}</b><br><small class="muted" data-dlt="${d.id}">${run ? d.pct + '% of ' + d.size : d.size + ' · ' + esc(d.from)}</small>${run ? `<div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${d.pct}" aria-label="Downloading ${esc(d.name)}"><i data-dlp="${d.id}" style="width:${d.pct}%"></i></div>` : ''}</span>${run ? iconBtn('dl-cancel', 'x', 'Cancel download', 'data-id="' + d.id + '"') : iconBtn('dl-open', 'open', 'Open file') + iconBtn('dl-folder', 'folder', 'Show in folder') + iconBtn('dl-del', 'trash', 'Remove from list', 'data-id="' + d.id + '"')}`);
}
function importBody() {
  const srcs = [['chrome', 'Chrome'], ['firefox', 'Firefox'], ['brave', 'Brave'], ['edge', 'Edge'], ['file', 'A file (HTML or CSV)']];
  if (imp.state === 'run') return `<div class="card"><h3>Importing from ${esc(srcs.find(s => s[0] === imp.src)[1])}</h3><div class="prog big" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${imp.pct}" aria-label="Import progress"><i data-impp style="width:${imp.pct}%"></i></div><p class="muted" data-impt>${imp.pct}%</p></div>`;
  if (imp.state === 'done') return `<div class="card"><h3>Done</h3><p>${imp.bm ? '412 bookmarks' : ''}${imp.bm && imp.hist ? ', ' : ''}${imp.hist ? '2,310 history items' : ''}${(imp.bm || imp.hist) && imp.pw ? ', ' : ''}${imp.pw ? '38 logins' : ''} imported. Nothing left your device.</p><button class="btn primary" data-action="imp-again">Import more</button> <button class="btn" data-nav="painz://start">Back to start</button></div>`;
  return `<div class="card"><h3>1. Where from</h3><div class="tiers" role="radiogroup" aria-label="Import from">${srcs.map(s => `<button type="button" class="tier edge" role="radio" aria-checked="${imp.src === s[0]}" data-action="imp-src" data-v="${s[0]}"><b>${s[1]}</b></button>`).join('')}</div></div>
    <div class="card"><h3>2. What to bring</h3>${[['bm', 'Bookmarks'], ['hist', 'History'], ['pw', 'Saved passwords']].map(x => `<div class="check">${chkBtn(x[0], imp[x[0]], x[1]).replace('data-chk="' + x[0] + '"', 'data-action="imp-chk" data-k="' + x[0] + '"')}<span>${x[1]}</span></div>`).join('')}<p class="muted">Cookies are not imported, so sites start fresh and trackers don't follow you.</p></div>
    <button class="btn primary" data-action="imp-go">${ico('dl', 'sm')} Import</button>`;
}

/* ---------- downloads ---------- */
function dlStart() { const d = { id: ++dlid, name: `price-list-${dlid}.pdf`, size: '2.4 MB', pct: 0, state: 'run', from: 'shop.example' }; dls.unshift(d); renderToolbar(); const b = $('[data-pop=dl]'); if (b) openPop(b, dlPopHTML); say('Download started'); }
setInterval(() => {
  let ch = false;
  dls.forEach(d => { if (d.state !== 'run') return; d.pct = Math.min(100, d.pct + 4 + Math.floor(Math.random() * 7)); if (d.pct >= 100) { d.state = 'done'; ch = true; toast(`Downloaded ${d.name}`); } $$(`[data-dlp="${d.id}"]`).forEach(e => { e.style.width = d.pct + '%'; e.parentNode.setAttribute('aria-valuenow', d.pct); }); $$(`[data-dlt="${d.id}"]`).forEach(e => e.textContent = d.state === 'run' ? `${d.pct}% of ${d.size}` : `${d.size} · ${d.from}`); });
  if (ch) { renderToolbar(); if (!pop.hidden && popFn === dlPopHTML) refreshPop(); const t = ft(); if (info(t.url).host === 'downloads') renderViewport(); }
}, 350);
function dlPopHTML() { return `<h3>Downloads</h3><div class="list tight">${dls.slice(0, 5).map(dlRow).join('') || '<p class="muted">No downloads yet.</p>'}</div><div class="sep"></div>${mi('dl-all', 'Show all downloads', '', '', 'dl')}`; }

/* ---------- toolbar / bookmarks bar wrappers ---------- */
const _renderToolbar = renderToolbar;
renderToolbar = function () {
  _renderToolbar();
  const t = ft(), burn = $('.tb.burn');
  if (burn) burn.insertAdjacentHTML('beforebegin', `<button class="tb" data-pop="dl" data-action="dl-pop" aria-haspopup="dialog" aria-label="Downloads${dlCount() ? ', ' + dlCount() + ' in progress' : ''}">${ico('dl')}${dlCount() ? `<span class="badge" aria-hidden="true">${dlCount()}</span>` : ''}</button>`);
  const sug = $('#sug'); if (sug && !info(t.url).internal) sug.insertAdjacentHTML('beforebegin', `<button class="tb star" data-action="bm-toggle" aria-pressed="${isBm(t.url)}" aria-label="${isBm(t.url) ? 'Remove bookmark' : 'Bookmark this page'}" data-tip="${isBm(t.url) ? 'Remove bookmark' : 'Bookmark this page (Alt+D)'}">${ico('star')}</button>`);
  renderBmBar();
};
function renderBmBar() {
  let bar = $('#bmbar'); if (!bar) { $('#toolwrap').insertAdjacentHTML('beforeend', '<nav id="bmbar" aria-label="Bookmarks"></nav>'); bar = $('#bmbar'); }
  bar.hidden = !S.bmbar || W().kind === 'tor';
  bar.innerHTML = bms.map(b => `<button type="button" class="bm" data-nav="${esc(b.url)}" data-tip="${esc(b.url.replace(/^https?:\/\//, ''))}">${favFor(b.url, b.title)}<span>${esc(b.title)}</span></button>`).join('') + `<span class="spacer"></span><button type="button" class="bm" data-nav="painz://bookmarks">${ico('folder', 'sm')}<span>All bookmarks</span></button>`;
}

/* ---------- find in page ---------- */
let fnd = { open: false, q: '', cs: false, i: 0, n: 0 };
function findHTML() { return `<div class="field edge"><input id="fq" placeholder="Find in page" aria-label="Find in page" value="${esc(fnd.q)}" autocomplete="off"></div><span id="fc" class="muted" role="status" aria-live="polite"></span><button class="tb" data-action="find-prev" aria-label="Previous match">${ico('up')}</button><button class="tb" data-action="find-next" aria-label="Next match">${ico('chev')}</button><button class="tb txtb" data-action="find-case" aria-pressed="${fnd.cs}" aria-label="Match case">Aa</button><button class="tb" data-action="find-close" aria-label="Close find bar">${ico('x')}</button>`; }
function findOpen() { let b = $('#findbar'); if (!b) { document.body.insertAdjacentHTML('beforeend', '<div id="findbar" role="search" hidden></div>'); b = $('#findbar'); } b.innerHTML = findHTML(); b.style.top = ($('#toolwrap').getBoundingClientRect().bottom + 6) + 'px'; b.hidden = false; fnd.open = true; const q = $('#fq'); q.focus(); q.select(); findRun(true); }
function findClose() { const b = $('#findbar'); if (b) b.hidden = true; fnd.open = false; findClear(); const v = $('#viewport'); if (v) v.focus(); }
function findClear() { $$('mark.pf').forEach(m => { const p = m.parentNode; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize(); }); }
function findRun(reset) {
  findClear(); const q = fnd.q; if (reset) fnd.i = 0; if (!q) { fnd.n = 0; return findCount(); }
  const root = $('.pane.focus .scroll') || $('.pane .scroll'); if (!root) return;
  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), fnd.cs ? 'g' : 'gi'), nodes = [], tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) { const n = tw.currentNode; if (n.parentNode.closest('script,style,button,.field,mark')) continue; if (re.test(n.nodeValue)) nodes.push(n); re.lastIndex = 0; }
  nodes.forEach(n => { const f = document.createDocumentFragment(); let last = 0, m; re.lastIndex = 0; while ((m = re.exec(n.nodeValue))) { f.append(n.nodeValue.slice(last, m.index)); const k = document.createElement('mark'); k.className = 'pf'; k.textContent = m[0]; f.append(k); last = m.index + m[0].length; if (!m[0].length) break; } f.append(n.nodeValue.slice(last)); n.parentNode.replaceChild(f, n); });
  fnd.n = $$('mark.pf').length; fnd.i = fnd.n ? (fnd.i % fnd.n + fnd.n) % fnd.n : 0; findCount(); const c = $$('mark.pf')[fnd.i]; if (c) { c.classList.add('cur'); c.scrollIntoView({ block: 'center' }); }
}
function findCount() { const c = $('#fc'); if (c) c.textContent = !fnd.q ? '' : fnd.n ? `${fnd.i + 1} of ${fnd.n}` : 'No results'; }
function findStep(d) { if (!fnd.n) return; fnd.i = (fnd.i + d + fnd.n) % fnd.n; $$('mark.pf').forEach((m, k) => m.classList.toggle('cur', k === fnd.i)); const c = $$('mark.pf')[fnd.i]; if (c) c.scrollIntoView({ block: 'center' }); findCount(); }
const _renderViewport = renderViewport;
renderViewport = function () { _renderViewport(); if (fnd.open) setTimeout(() => findRun(false), 0); };

/* ---------- permission prompts ---------- */
const PERM = { location: ['pin2', 'Know your location'], notifications: ['bell', 'Send you notifications'], camera: ['cam', 'Use your camera'] };
function permPop(kind) {
  const host = hostOf(ft().url), p = PERM[kind]; let remember = true;
  const anchor = $('[data-pop=site]'); if (!anchor) return;
  openPop(anchor, () => `<h3>${esc(host)} wants to</h3><div class="row">${ico(p[0])}<b>${p[1]}</b></div><div class="check">${chkBtn('rem', true, 'Remember my choice')}<span>Remember my choice for this site</span></div><div class="seg" role="group" aria-label="Choice"><button data-action="perm-set" data-kind="${kind}" data-v="block">Block</button><button data-action="perm-set" data-kind="${kind}" data-v="once">Allow this time</button><button data-action="perm-set" data-kind="${kind}" data-v="allow" data-keep>Allow</button></div><p class="muted" style="font-size:.85em;margin:8px 0 0">Painz asks only when you click something on the page, never on its own.</p>`);
}

/* ---------- tab search, drag, hover preview ---------- */
function tabSearch() {
  const all = Object.values(wins).flatMap(w => w.tabs.map(t => ({ t, w }))); let idx = 0;
  openModal(`<h2>${ico('tabs')} Search tabs</h2><div class="field edge"><input id="tsq" placeholder="Search open tabs" aria-label="Search open tabs" data-autofocus></div><ul id="tsl" class="tsl" role="listbox" aria-label="Open tabs"></ul>`);
  const inp = $('#tsq'), ul = $('#tsl'); let f = all;
  const draw = () => { const q = inp.value.toLowerCase(); f = all.filter(x => (x.t.title + x.t.url).toLowerCase().includes(q)); idx = Math.min(idx, Math.max(0, f.length - 1)); ul.innerHTML = f.map((x, i) => `<li role="option" data-i="${i}" aria-selected="${i === idx}">${favHTML(x.t)}<span class="grow">${esc(x.t.title)}<br><small class="mono">${esc(x.t.url.replace(/^https?:\/\//, ''))}</small></span><span class="dot" style="--c:${(wsList(x.w).find(s => s.id === x.t.ws) || {}).color || '#888'}"></span></li>`).join('') || '<li>No matching tabs</li>'; };
  const go = x => { closeModal(); cur = all.find(a => a === x).w.kind; if (x.w.kind === 'normal') { wins.normal.ws = x.t.ws; wins.normal.active = x.t.id; wins.normal.split = null; } else { wins.tor.active = x.t.id; } renderAll(); };
  inp.addEventListener('input', () => { idx = 0; draw(); });
  inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); idx = (idx + 1) % f.length; draw(); } else if (e.key === 'ArrowUp') { e.preventDefault(); idx = (idx - 1 + f.length) % f.length; draw(); } else if (e.key === 'Enter' && f[idx]) go(f[idx]); });
  ul.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) go(f[+li.dataset.i]); });
  draw();
}
const _renderTabs = renderTabs;
renderTabs = function () { _renderTabs(); $$('.tab').forEach(t => t.draggable = true); };
let dragId = null;
document.addEventListener('dragstart', e => { const t = e.target.closest && e.target.closest('.tab'); if (!t) return; dragId = +t.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(dragId)); $('#hovercard').hidden = true; });
document.addEventListener('dragover', e => { const t = e.target.closest && e.target.closest('.tab'); if (!t || dragId === null) return; e.preventDefault(); $$('.tab').forEach(x => x.classList.remove('dropb', 'dropa')); const r = t.getBoundingClientRect(), horiz = !!t.closest('.htabs'); const before = horiz ? e.clientX < r.left + r.width / 2 : e.clientY < r.top + r.height / 2; t.classList.add(before ? 'dropb' : 'dropa'); });
document.addEventListener('drop', e => { const t = e.target.closest && e.target.closest('.tab'); if (!t || dragId === null) return; e.preventDefault(); const w = W(), from = w.tabs.findIndex(x => x.id === dragId), mv = w.tabs.splice(from, 1)[0], to = w.tabs.findIndex(x => x.id === +t.dataset.id), after = t.classList.contains('dropa'); mv.pinned = tabById(w, +t.dataset.id).pinned; w.tabs.splice(to + (after ? 1 : 0), 0, mv); dragId = null; renderTabs(); say('Tab moved'); });
document.addEventListener('dragend', () => { dragId = null; $$('.tab').forEach(x => x.classList.remove('dropb', 'dropa')); });
let hcT;
document.body.insertAdjacentHTML('beforeend', '<div id="hovercard" role="tooltip" hidden></div>');
document.addEventListener('mouseover', e => {
  const tab = e.target.closest && e.target.closest('.tab'); clearTimeout(hcT); if (!tab) { $('#hovercard').hidden = true; return; }
  hcT = setTimeout(() => { if (dragId !== null) return; const t = tabById(W(), +tab.dataset.id); if (!t) return; const i = info(t.url), s = SITES[i.host], r = tab.getBoundingClientRect(), c = $('#hovercard');
    c.innerHTML = `<div class="thumb" style="--tc:${s ? s.color : 'var(--accent)'}"><b>${esc((s ? s.title : t.title)[0])}</b></div><div class="hct"><b>${esc(t.title)}</b><span class="muted mono">${esc(i.internal ? t.url : i.host)}</span><span class="muted">${i.internal ? 'Painz page' : (38 + (t.id * 7) % 90) + ' MB'}${t.blocked ? ' · ' + t.blocked + ' trackers blocked' : ''}</span></div>`;
    c.hidden = false; const horiz = !!tab.closest('.htabs'); c.style.left = Math.max(8, horiz ? Math.min(innerWidth - 270, r.left) : Math.min(innerWidth - 270, r.right + 8)) + 'px'; c.style.top = (horiz ? r.bottom + 6 : Math.min(innerHeight - 150, r.top)) + 'px';
  }, 650);
});
document.addEventListener('mousedown', () => { $('#hovercard').hidden = true; clearTimeout(hcT); });

/* ---------- actions ---------- */
Object.assign(A, {
  'dl-pop': el => openPop(el, dlPopHTML), 'dl-start': dlStart, 'dl-all': () => { closePop(false); newTabAt('painz://downloads'); },
  'dl-cancel': el => { dls = dls.filter(d => d.id !== +el.dataset.id); renderToolbar(); renderViewport(); refreshPop(); }, 'dl-del': el => { dls = dls.filter(d => d.id !== +el.dataset.id); renderViewport(); refreshPop(); },
  'dl-clear': () => { dls = dls.filter(d => d.state === 'run'); renderViewport(); }, 'dl-open': () => toast('Opens the file in its default app (prototype)'), 'dl-folder': () => toast('Shows the file in its folder (prototype)'),
  'bm-toggle': () => { const t = ft(); if (isBm(t.url)) { bms = bms.filter(b => b.url !== t.url); toast('Bookmark removed'); } else { bms.push({ url: t.url, title: t.title }); toast('Bookmarked'); } renderToolbar(); },
  'bm-del': el => { bms = bms.filter(b => b.url !== el.dataset.url); renderToolbar(); renderViewport(); },
  'hist-del': el => { hist = hist.filter(h => h.url !== el.dataset.url); renderViewport(); },
  'hist-clear': () => { openModal(`<h2>${ico('trash')} Clear history?</h2><p class="muted">This removes ${hist.length} pages from your history on this device. Bookmarks and passwords are kept.</p><div class="actions"><button class="btn" data-action="closedlg" data-autofocus>Cancel</button><button class="btn danger" data-action="hist-clear-ok">Clear history</button></div>`); },
  'hist-clear-ok': () => { hist = []; closeModal(); renderViewport(); toast('History cleared'); },
  'find-open': findOpen, 'find-close': findClose, 'find-next': () => findStep(1), 'find-prev': () => findStep(-1), 'find-case': () => { fnd.cs = !fnd.cs; $('#findbar').innerHTML = findHTML(); $('#fq').focus(); findRun(true); },
  perm: el => permPop(el.dataset.kind), 'perm-set': el => { const host = hostOf(ft().url); (perms[host] = perms[host] || {})[el.dataset.kind] = el.dataset.v; closePop(false); toast(el.dataset.v === 'block' ? `Blocked for ${host}` : `Allowed for ${host}`); },
  disc: el => { const b = $('#' + el.dataset.id), open = b.hidden; b.hidden = !open; el.setAttribute('aria-expanded', String(open)); },
  allowhttp: el => { allowHttp.add(el.dataset.host); navigate(ft().url); }, ignoreblock: el => { ignoredBlock.add(el.dataset.host); navigate(ft().url); },
  'tab-search': tabSearch, 'pw-lock': () => { unlocked = false; renderViewport(); }, 'pw-show': el => { shown[el.dataset.id] = !shown[el.dataset.id]; renderViewport(); }, 'pw-copy': () => toast('Password copied. It clears from the clipboard in 30 seconds.'),
  'pw-del': el => { logins = logins.filter(l => l.id !== +el.dataset.id); renderViewport(); },
  'imp-src': el => { imp.src = el.dataset.v; renderViewport(); }, 'imp-chk': el => { imp[el.dataset.k] = !imp[el.dataset.k]; renderViewport(); }, 'imp-again': () => { imp.state = 'idle'; imp.pct = 0; renderViewport(); },
  'imp-go': () => { imp.state = 'run'; imp.pct = 0; renderViewport(); const iv = setInterval(() => { imp.pct = Math.min(100, imp.pct + 6 + Math.floor(Math.random() * 9)); $$('[data-impp]').forEach(e => { e.style.width = imp.pct + '%'; e.parentNode.setAttribute('aria-valuenow', imp.pct); }); $$('[data-impt]').forEach(e => e.textContent = imp.pct + '%'); if (imp.pct >= 100) { clearInterval(iv); imp.state = 'done'; if (imp.bm) { bms.push({ url: 'https://example.org/', title: 'Imported: example.org' }); } renderViewport(); renderToolbar(); say('Import finished'); } }, 220); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]'); if (!f) return;
  /* custom validation: no native "Please fill out this field" bubble */
  $$('.ferr', f).forEach(x => x.replaceWith()); $$('.field.bad', f).forEach(x => x.classList.toggle('bad', false));
  const empty = $$('input[data-req]', f).filter(i => !i.value.trim());
  if (empty.length) { e.preventDefault(); e.stopImmediatePropagation(); empty.forEach(i => { i.parentNode.classList.add('bad'); i.parentNode.insertAdjacentHTML('afterend', '<span class="ferr" role="alert">Required</span>'); }); empty[0].focus(); return; }
  const d = new FormData(f);
  if (f.dataset.form === 'unlock') { e.preventDefault(); unlocked = true; renderViewport(); say('Passwords unlocked'); }
  if (f.dataset.form === 'login') { e.preventDefault(); logins.push({ id: Date.now(), site: d.get('site'), user: d.get('user'), pw: d.get('pw'), reuse: false }); renderViewport(); toast('Login saved'); }
}, true);
document.addEventListener('input', e => {
  const k = e.target.dataset && e.target.dataset.filter; if (k) { const q = e.target.value.toLowerCase(); $$('.lrow').forEach(r => r.hidden = !!q && !r.textContent.toLowerCase().includes(q)); }
  if (e.target.id === 'fq') { fnd.q = e.target.value; findRun(true); }
});
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (e.target.id === 'fq') { if (e.key === 'Enter') { e.preventDefault(); findStep(e.shiftKey ? -1 : 1); } if (e.key === 'Escape') { e.preventDefault(); findClose(); } return; }
  if ((mod && k === 'f') || (e.altKey && !mod && k === 'f')) { e.preventDefault(); findOpen(); }
  else if (e.altKey && !mod && !e.shiftKey && k === 'a') { e.preventDefault(); tabSearch(); }
  else if (e.altKey && !mod && !e.shiftKey && k === 'd') { e.preventDefault(); if (!info(ft().url).internal) A['bm-toggle'](); }
  else if (mod && e.shiftKey && k === 'o') { e.preventDefault(); newTabAt('painz://bookmarks'); }
  else if (mod && k === 'j') { e.preventDefault(); newTabAt('painz://downloads'); }
  else if (mod && k === 'h') { e.preventDefault(); newTabAt('painz://history'); }
}, true);
/* the permission "Remember" checkbox and similar plain custom checks just toggle visually */
const _menu = menuPopHTML;
menuPopHTML = function () { const h = _menu(), at = '<button class="menu-item" role="menuitem" data-action="settings"'; return h.replace(at, mi('tab-search', 'Search tabs', 'Alt+A', '', 'tabs') + mi('find-open', 'Find in page', 'Ctrl+F', '', 'search') + '<div class="sep"></div>' + mi('go-bm', 'Bookmarks', 'Ctrl+Shift+O', '', 'star') + mi('go-hist', 'History', 'Ctrl+H', '', 'clock') + mi('dl-all', 'Downloads', 'Ctrl+J', '', 'dl') + mi('go-pw', 'Passwords', '', '', 'key') + '<div class="sep"></div>' + at); };
Object.assign(A, { 'go-bm': () => { closePop(false); newTabAt('painz://bookmarks'); }, 'go-hist': () => { closePop(false); newTabAt('painz://history'); }, 'go-pw': () => { closePop(false); newTabAt('painz://passwords'); } });
const _actions = actions;
actions = function () { return _actions().concat([['Search tabs', 'Alt+A', tabSearch], ['Find in page', 'Ctrl+F', findOpen], ['Bookmarks', 'Ctrl+Shift+O', () => newTabAt('painz://bookmarks')], ['History', 'Ctrl+H', () => newTabAt('painz://history')], ['Downloads', 'Ctrl+J', () => newTabAt('painz://downloads')], ['Passwords', '', () => newTabAt('painz://passwords')], ['Import data from another browser', '', () => newTabAt('painz://import')], ['Show or hide bookmarks bar', '', () => { S.bmbar = !S.bmbar; save(); renderBmBar(); }], ['Simulate a download', '', dlStart], ['Error page gallery (design review)', '', () => newTabAt('painz://errors')]]); };
helpDialog = function () {
  const rows = [['Alt+T', 'New tab'], ['Alt+W', 'Close tab'], ['Alt+A', 'Search tabs'], ['Ctrl+F or Alt+F', 'Find in page'], ['Alt+D', 'Bookmark this page'], ['Ctrl+L or Alt+L', 'Focus address bar'], ['Ctrl+K', 'Command palette'], ['Ctrl+H', 'History'], ['Ctrl+J', 'Downloads'], ['Ctrl+Shift+O', 'Bookmarks'], ['Alt+S', 'Split view'], ['Alt+B', 'Burn everything'], ['Alt+Shift+V', 'Switch tab layout'], ['↑ ↓ / ← →', 'Move between tabs'], ['Delete', 'Close the focused tab'], ['Esc', 'Close a menu, dialog or find bar'], ['?', 'This list']];
  openModal(`<h2 id="help-title">Keyboard shortcuts</h2><p class="muted">Your real browser may grab Ctrl+T and Ctrl+W, so this prototype also uses Alt.</p>${rows.map(r => `<div class="row" style="justify-content:space-between"><span>${r[1]}</span><kbd>${r[0]}</kbd></div>`).join('')}<div class="actions"><button class="btn primary" data-action="closedlg" data-autofocus>Close</button></div>`);
};
renderAll();
