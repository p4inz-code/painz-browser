'use strict';
/* Painz Browser: interactive UI prototype. No build, no network, no real browsing. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- icons ---------- */
const P = {
  back: 'M20 12H5M11 6L5 12l6 6', fwd: 'M4 12h15M13 6l6 6-6 6', reload: 'M18 9l-2-3H9L6 9v6l3 3h6l3-3M18 5v4h-4',
  shield: 'M12 3l8 3v7l-8 8-8-8V6z', lock: 'M6 11h12v9H6zM9 11V8l1.5-2h3L15 8v3', plus: 'M12 4v16M4 12h16', x: 'M5 5l14 14M19 5L5 19', split: 'M4 5h16v14H4zM12 5v14',
  flame: 'M12 2l4 6-2 3 4 5-3 6H9l-3-6 4-5-1-3z', menu: 'M4 7h16M4 12h11M4 17h16', search: 'M10 4l4 2 2 4-2 4-4 2-4-2-2-4 2-4zM15 15l6 6', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M13 4v6M7 14v6',
  globe: 'M12 3l7 4v10l-7 4-7-4V7zM5 7l7 4 7-4M12 11v10', onion: 'M12 3l6 9-6 9-6-9zM12 8l-2 4 2 5 2-5z', box: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5', side: 'M4 5h16v14H4zM9 5v14',
  home: 'M4 12l8-8 8 8M6 10v10h12V10', chev: 'M6 9l6 6 6-6', check: 'M5 12l5 5 9-10', pin: 'M8 4h8l-1 6 3 3H6l3-3zM12 13v8', kbd: 'M3 7h18v10H3zM8 11h.01M12 11h.01M16 11h.01M8 14h8',
  eye: 'M2 12l5-6h10l5 6-5 6H7zM12 9l3 3-3 3-3-3z', lay: 'M3 5h18v14H3zM3 10h18', user: 'M12 4l4 4-4 4-4-4zM4 21l4-6h8l4 6', info: 'M12 3l9 9-9 9-9-9zM12 11v5M12 8v.01', dl: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  net: 'M4 15l8-8 8 8M8 17l4-4 4 4M12 20v.01', text: 'M5 6h14M12 6v13M9 19h6', pal: 'M12 3l9 6-3 12H6L3 9z', sync: 'M5 9l4-4 4 4M9 5v10M19 15l-4 4-4-4M15 19V9'
};
Object.assign(P, { shieldFill: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM12 5.5v13', shieldBars: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM6.5 10h11M6.5 13.5h11' });
const ico = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

/* ---------- colour maths (WCAG) ---------- */
const hex2rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb2hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const lum = h => { const [r, g, b] = hex2rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mix = (a, b, t) => rgb2hex(hex2rgb(a).map((v, i) => v + (hex2rgb(b)[i] - v) * t));
function ensure(fg, bg, min) { // nudge fg toward black/white until it meets the ratio on bg
  const target = lum(bg) > .5 ? '#000000' : '#ffffff'; let c = fg;
  for (let i = 0; i < 20 && contrast(c, bg) < min; i++) c = mix(c, target, .1);
  return c;
}
const inkFor = h => contrast(h, '#0a0a0a') >= contrast(h, '#ffffff') ? '#0a0a0a' : '#ffffff';

/* ---------- settings ---------- */
const DEF = {
  theme: 'dark', preset: 'painz', pal: null, accent: '#9b72ff', density: 'comfortable', radius: 5, fs: 13, reduce: false, dys: false,
  layout: 'vertical', collapsed: false, onion: false, engine: 'DuckDuckGo', fp: 'standard', https: true, gpc: true, safe: true,
  doh: true, dohProv: 'Quad9', webrtc: true, netMode: 'direct', bridge: 'none', burnHist: true, burnCook: true, burnCache: true, burnTabs: true,
  caret: false, strongFocus: true, announce: 'normal', zoom: 100
};
let S = Object.assign({}, DEF, { reduce: matchMedia('(prefers-reduced-motion: reduce)').matches });
try { Object.assign(S, JSON.parse(localStorage.getItem('painz-proto') || '{}')); } catch (e) { /* storage blocked: fine */ }
const save = () => { try { localStorage.setItem('painz-proto', JSON.stringify(S)); } catch (e) { /* ignore */ } };

const PRESETS = {
  painz: { name: 'Fracture', theme: 'dark', accent: '#a584ff', radius: 5, p1: '#170f2b', p2: '#a584ff' },
  paper: { name: 'Bone', theme: 'light', accent: '#5b2fd0', radius: 5, p1: '#f7f5fb', p2: '#5b2fd0' },
  mocha: { name: 'Mocha', theme: 'dark', accent: '#cba6f7', radius: 5, p1: '#181825', p2: '#cba6f7', pal: { bg: '#11111b', surface: '#181825', surface2: '#1e1e2e', surface3: '#313244', text: '#cdd6f4', dim: '#a6adc8', line: '#313244', bstrong: '#7f849c' } },
  gruv: { name: 'Gruvbox', theme: 'dark', accent: '#fe8019', radius: 5, p1: '#282828', p2: '#fe8019', pal: { bg: '#1d2021', surface: '#282828', surface2: '#32302f', surface3: '#3c3836', text: '#ebdbb2', dim: '#bdae93', line: '#504945', bstrong: '#928374', dt: '#ff8f9c' } },
  nord: { name: 'Nord', theme: 'dark', accent: '#88c0d0', radius: 5, p1: '#2e3440', p2: '#88c0d0', pal: { bg: '#242933', surface: '#2e3440', surface2: '#353c4a', surface3: '#3b4252', text: '#eceff4', dim: '#aeb7c7', line: '#434c5e', bstrong: '#8793ab', dt: '#ff8f9c' } },
  tokyo: { name: 'Tokyo', theme: 'dark', accent: '#7aa2f7', radius: 5, p1: '#1a1b26', p2: '#7aa2f7', pal: { bg: '#13141c', surface: '#1a1b26', surface2: '#1f2335', surface3: '#2a2e45', text: '#c0caf5', dim: '#9aa5ce', line: '#2f334d', bstrong: '#7982b5' } },
  terminal: { name: 'Terminal', theme: 'dark', accent: '#7dff6a', radius: 0, p1: '#050805', p2: '#7dff6a' },
  contrast: { name: 'High contrast dark', theme: 'hc', accent: '#ffe600', radius: 5, p1: '#000000', p2: '#ffe600' },
  contrastlight: { name: 'High contrast light', theme: 'light', accent: '#0b3fd6', radius: 5, p1: '#ffffff', p2: '#0b3fd6', pal: { bg: '#ffffff', surface: '#ffffff', surface2: '#ffffff', surface3: '#e6e6e6', text: '#000000', dim: '#1a1a1a', line: '#000000', bstrong: '#000000' } }
};
const PALK = ['bg', 'surface', 'surface2', 'surface3', 'text', 'dim', 'line', 'bstrong'];
const surf3 = () => S.pal ? S.pal.surface3 : (resolvedTheme() === 'light' ? '#ded8ec' : '#1f1738');
const SWATCHES = ['#9b72ff', '#6ea8ff', '#ff7ac6', '#ffc857', '#7dff6a', '#ff6b81', '#5b2fd0', '#4de1ff'];
const ENG = ['DuckDuckGo', 'Google', 'Bing', 'Brave Search', 'Startpage', 'Ecosia', 'Qwant', 'Wikipedia', 'SearXNG (your instance)'];
const ONIONENG = ['DuckDuckGo Onion', 'Ahmia', 'Torch'];

function resolvedTheme() { return S.theme === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : S.theme; }
function apply() {
  const th = resolvedTheme(), r = document.documentElement;
  r.dataset.theme = th; r.dataset.density = S.density; r.dataset.font = S.dys ? 'dys' : '';
  r.style.setProperty('--cut', S.radius + 'px'); r.style.setProperty('--fs', S.fs + 'px');
  r.classList.toggle('reduce', S.reduce);
  if (S.pal && S.pal.dt && th !== 'hc') r.style.setProperty('--danger-text', S.pal.dt); else r.style.removeProperty('--danger-text');
  PALK.forEach(k => S.pal && th !== 'hc' ? r.style.setProperty('--' + k, S.pal[k]) : r.style.removeProperty('--' + k));
  if (th === 'hc') ['--accent', '--accent-ink', '--accent-text'].forEach(v => r.style.removeProperty(v));
  else {
    const surf = surf3();
    r.style.setProperty('--accent', S.accent); r.style.setProperty('--accent-ink', inkFor(S.accent));
    r.style.setProperty('--accent-text', ensure(S.accent, surf, 4.5));
  }
  const app = $('#app');
  if (app) { ['gradient', 'shine', 'metal'].forEach(f => app.classList.toggle('fx-' + f, S.effect === f)); app.classList.toggle('layout-horizontal', S.layout === 'horizontal'); app.classList.toggle('sb-collapsed', S.collapsed && S.layout === 'vertical'); app.classList.toggle('tor', W().kind === 'tor'); app.classList.toggle('split', !!W().split); }
}
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => S.theme === 'auto' && apply());

/* ---------- sites (all fictional) ---------- */
const SITES = {
  'daily-planet.example': { title: 'Daily Planet', kind: 'news', color: '#c0392b', trackers: [['ads.adnet.example', 'Advertising', 14], ['pixel.metricly.example', 'Analytics', 9], ['share.sociallink.example', 'Social', 6], ['fp.fingerprint-demo.example', 'Fingerprinting', 3]] },
  'wiki.example': { title: 'Open Wiki: Bicycle', kind: 'wiki', color: '#2b6cb0', trackers: [] },
  'shop.example': { title: 'Corner Shop', kind: 'shop', color: '#d97706', trackers: [['ads.adnet.example', 'Advertising', 22], ['track.retarget.example', 'Retargeting', 17], ['pixel.metricly.example', 'Analytics', 8], ['fp.fingerprint-demo.example', 'Fingerprinting', 4]] },
  'bank.example': { title: 'Northstar Bank (demo)', kind: 'bank', color: '#0f766e', fragile: true, trackers: [['analytics.bank.example', 'Analytics', 2]] },
  'demolibrary3q9x.onion': { title: 'Demo Library (onion)', kind: 'onion', color: '#8b5cf6', trackers: [] }
};
const COUNTRIES = ['Germany', 'Netherlands', 'Sweden', 'Switzerland', 'Iceland', 'Canada', 'Romania', 'Finland'];

/* ---------- state ---------- */
let tid = 1;
let WSL = [{ id: 'personal', name: 'Personal', color: '#9b72ff', proxy: 'direct' }, { id: 'work', name: 'Work', color: '#60a5fa', proxy: 'direct' }, { id: 'shop', name: 'Shopping', color: '#fbbf24', proxy: 'direct' }];
const TORWS = [{ id: 'tor', name: 'Tor window', color: '#4de1ff', proxy: 'tor' }];
const over = {};           // per-site overrides: host -> {tier, off}
let hist = [{ url: 'https://daily-planet.example/', title: 'Daily Planet' }, { url: 'https://wiki.example/', title: 'Open Wiki: Bicycle' }];
let stats = { blocked: 1284, sites: 57 };
let proxyType = 'SOCKS5'; let fxReveal = false; let wins = {}; let cur = 'normal'; let circuitN = 0; let proxies = [{ name: 'Home VPN', type: 'SOCKS5', addr: '10.8.0.1:1080' }];
const W = () => wins[cur];
const wsList = w => w.kind === 'tor' ? TORWS : WSL;
const curWs = w => wsList(w).find(x => x.id === w.ws) || wsList(w)[0];
const tabById = (w, id) => w.tabs.find(t => t.id === id);
const paneTab = (w, p) => tabById(w, p === 'R' && w.split ? w.split : w.active);
const ft = () => paneTab(W(), W().pane);
const wsTabs = w => w.tabs.filter(t => t.ws === w.ws);

function info(url) {
  let m = /^painz:\/\/([^\/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/.exec(url);
  if (m) return { internal: true, host: m[1], path: m[2], q: new URLSearchParams(m[3] || '').get('q') || '', hash: (m[4] || '').slice(1) };
  try { const u = new URL(url); return { internal: false, host: u.hostname, path: u.pathname, q: '', hash: '' }; } catch (e) { return { internal: false, host: url, path: '', q: '', hash: '' }; }
}
function normalize(input) {
  input = input.trim(); if (!input) return 'painz://start';
  if (/^(painz|https?):\/\//.test(input)) return input;
  if (/^[^\s\/]+\.(onion|example|com|org|net|io)(\/\S*)?$/i.test(input)) return (/\.onion(\/|$)/i.test(input) ? 'http://' : 'https://') + input;
  return 'painz://search?q=' + encodeURIComponent(input);
}
function titleFor(url) {
  const i = info(url);
  if (i.internal) return { start: 'New tab', settings: 'Settings', search: (i.q || 'Search') + ' – Search' }[i.host] || 'Painz';
  return (SITES[i.host] || {}).title || 'Page not found';
}
const tierFor = (w, host) => w.kind === 'tor' ? 'torlevel' : ((over[host] && over[host].tier) || S.fp);
const protOn = (w, host) => w.kind === 'tor' || !(over[host] && over[host].off);
function blockedFor(w, t) {
  const i = info(t.url), s = SITES[i.host];
  if (i.internal || !s || !protOn(w, i.host)) return 0;
  return s.trackers.reduce((a, x) => a + x[2], 0);
}
function go(w, t, url, push = true) {
  t.url = url; t.title = titleFor(url);
  if (push) { t.hist = t.hist.slice(0, t.hi + 1); t.hist.push(url); t.hi = t.hist.length - 1; }
  t.blocked = blockedFor(w, t);
  if (!info(url).internal && w.kind === 'normal' && SITES[info(url).host]) {
    stats.blocked += t.blocked; stats.sites++;
    if (!hist.find(h => h.url === url)) hist.unshift({ url, title: t.title });
  }
}
function mkTab(w, url, ws) { const t = { id: tid++, ws: ws || w.ws, url: '', title: '', hist: [], hi: -1, pinned: false, blocked: 0 }; w.tabs.push(t); go(w, t, url); return t; }
function mkWin(kind) { const w = { kind, tabs: [], active: null, split: null, pane: 'L', ws: kind === 'tor' ? 'tor' : 'personal', pct: 50 }; w.active = mkTab(w, 'painz://start').id; return w; }
wins.normal = mkWin('normal');
{ const w = wins.normal; w.tabs[0].pinned = false; mkTab(w, 'https://daily-planet.example/'); mkTab(w, 'https://wiki.example/'); const p = mkTab(w, 'painz://settings#privacy'); p.pinned = true; mkTab(w, 'https://shop.example/', 'shop'); mkTab(w, 'https://wiki.example/', 'work'); }

/* ---------- helpers ---------- */
const hue = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
function favHTML(t) {
  const i = info(t.url);
  if (i.internal) return `<span class="fav" style="--fc:var(--accent);color:var(--accent-ink)" aria-hidden="true">${i.host === 'settings' ? 'S' : 'P'}</span>`;
  const s = SITES[i.host];
  return `<span class="fav" style="--fc:${s ? s.color : '#667'}" aria-hidden="true">${esc((s ? s.title : '?')[0])}</span>`;
}
function say(m, force) { if (S.announce === 'quiet' && !force) return; $('#live').textContent = ''; setTimeout(() => $('#live').textContent = m, 30); }
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; say(m); clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2800); }
const dispURL = t => info(t.url).internal ? (info(t.url).host === 'start' ? '' : t.url) : t.url.replace(/^https?:\/\//, '');

/* ---------- chrome rendering ---------- */
function tabHTML(t, w, opts = {}) {
  const ws = wsList(w).find(x => x.id === t.ws) || wsList(w)[0];
  const sel = (w.active === t.id && !(w.split && w.pane === 'R')) || (w.split === t.id && w.pane === 'R');
  const insplit = w.split && (w.split === t.id || w.active === t.id);
  return `<div class="tab ${t.pinned ? 'pinned' : ''} ${insplit ? 'insplit' : ''} ${t.fresh ? 'fresh' : ''}" role="tab" data-id="${t.id}" aria-selected="${sel}" tabindex="${sel ? 0 : -1}" style="--c:${ws.color}" aria-label="${esc(t.title)}${t.pinned ? ', pinned' : ''}">
    ${opts.n && !t.pinned ? `<span class="ix" aria-hidden="true">${opts.n}</span>` : ''}${favHTML(t)}${t.pinned ? '' : `<span class="t">${esc(t.title)}</span><span class="x" role="presentation" data-action="closetab" data-id="${t.id}">${ico('x', 'sm')}</span>`}</div>`;
}
function renderTitlebar() {
  const w = W(), hz = S.layout === 'horizontal', ws = curWs(w);
  const tabs = wsTabs(w).sort((a, b) => b.pinned - a.pinned);
  $('#titlebar').innerHTML = `
    <div class="brand"><span class="logo">${logoSVG()}</span><span>Painz</span></div>
    ${hz ? `<button class="ws-btn" data-pop="ws" data-action="ws-pop" aria-haspopup="menu" aria-label="Workspace: ${esc(ws.name)}"><span class="dot" style="--c:${ws.color}"></span><span class="nm">${esc(ws.name)}</span>${ico('chev', 'sm')}</button>
    <div class="htabs" role="tablist" aria-label="Tabs" aria-orientation="horizontal">${tabs.map(t => tabHTML(t, w, { h: true }).replace('class="tab ', t.pinned ? 'class="tab pinned ' : 'class="tab ')).join('')}<button class="newtab-h" data-action="newtab" aria-label="New tab">${ico('plus')}</button></div>` : '<div class="spacer"></div>'}
    ${wins.tor ? `<div class="winpills" role="group" aria-label="Windows"><button data-action="win" data-k="normal" aria-pressed="${cur === 'normal'}">${ico('globe', 'sm')}<span>Normal</span></button><button data-action="win" data-k="tor" aria-pressed="${cur === 'tor'}">${ico('onion', 'sm')}<span>Tor</span></button></div>` : ''}
    <div class="wc"><button data-action="proto" aria-label="Minimize (prototype)">&#8211;</button><button data-action="proto" aria-label="Maximize (prototype)">&#9633;</button><button class="x" data-action="proto" aria-label="Close (prototype)">${ico('x', 'sm')}</button></div>`;
}
function renderToolbar() {
  const w = W(), t = ft(), i = info(t.url), mode = w.kind === 'tor' ? 'tor' : (curWs(w).proxy !== 'direct' || S.netMode === 'proxy' ? 'proxy' : 'direct');
  const secure = i.internal ? ['painz', 'Painz page'] : (/^http:/.test(t.url) && !/\.onion/.test(i.host) ? ['warn', 'Not secure'] : ['ok', i.host.endsWith('.onion') ? 'Onion service' : 'Secure']);
  const on = protOn(w, i.host);
  $('#toolbar').innerHTML = `
    ${S.layout === 'vertical' ? `<button class="tb" data-action="collapse" aria-pressed="${!S.collapsed}" aria-label="${S.collapsed ? 'Show' : 'Hide'} the sidebar" data-tip="${S.collapsed ? 'Show' : 'Hide'} the sidebar (\`)">${ico('side')}</button>` : ''}
    <button class="tb" data-action="back" aria-label="Back" ${t.hi > 0 ? '' : 'disabled'}>${ico('back')}</button>
    <button class="tb" data-action="fwd" aria-label="Forward" ${t.hi < t.hist.length - 1 ? '' : 'disabled'}>${ico('fwd')}</button>
    <button class="tb" data-action="reload" aria-label="Reload">${ico('reload')}</button>
    <button class="tb" data-action="home" aria-label="Home">${ico('home')}</button>
    <div id="omni">
      <button class="chip ${mode === 'tor' ? 'torchip' : ''}" data-pop="conn" data-action="conn-pop" aria-haspopup="dialog" aria-label="Connection: ${{ tor: 'through Tor', proxy: 'through a proxy', direct: 'direct' }[mode]}">${ico(mode === 'tor' ? 'onion' : mode === 'proxy' ? 'net' : 'globe', 'sm')}<span class="lbl">${{ tor: 'Tor', proxy: 'Proxy', direct: 'Direct' }[mode]}</span></button>
      <button class="chip ${secure[0] === 'warn' ? 'warn' : ''}" data-pop="site" data-action="shield-pop" aria-haspopup="dialog" aria-label="Site information: ${secure[1]}">${ico(secure[0] === 'painz' ? 'info' : 'lock', 'sm')}<span class="lbl">${secure[1]}</span></button>
      <span class="ps1" aria-hidden="true">${ico('chev', 'sm')}</span><input id="omnibox" role="combobox" aria-expanded="false" aria-controls="sug" aria-autocomplete="list" autocomplete="off" spellcheck="false" aria-label="Address and search bar" placeholder="Search with ${esc(S.engine)} or enter address" value="${esc(dispURL(t))}">
      <div id="sug" class="suggest" role="listbox" aria-label="Suggestions" hidden></div>
    </div>
    ${(() => { const ii = info(t.url), lv = w.kind === 'tor' ? 'tor' : (ii.internal ? S.fp : tierFor(w, ii.host)); const L = { standard: ['shield', 'Standard'], strict: ['shieldFill', 'Strict'], torlevel: ['shieldBars', 'Tor-level'], tor: ['onion', 'Tor'] }[lv] || ['shield', 'Standard'];
      return `<button class="tb lvl lvl-${lv}" data-pop="shield" data-action="shield-pop" aria-haspopup="dialog" aria-label="Protection: ${L[1]}. ${t.blocked} trackers blocked on this page">${ico(L[0])}<span class="lvl-t">${L[1]}</span>${t.blocked ? `<span class="badge" aria-hidden="true">${t.blocked}</span>` : ''}</button>`; })()}
    <button class="tb" data-action="split" aria-pressed="${!!w.split}" aria-label="Split view" data-tip="Split view (Alt+S)">${ico('split')}</button>
    <button class="tb" data-pop="ext" data-action="ext-pop" aria-haspopup="menu" aria-label="Extensions">${ico('box')}</button>
    <button class="tb burn" data-action="burn" aria-label="Burn: erase everything" data-tip="Burn (Alt+B)">${ico('flame')}</button>
    <button class="tb" data-pop="menu" data-action="menu" aria-haspopup="menu" aria-label="Main menu">${ico('menu')}</button>`;
  bindOmni();
}
function renderSidebar() {
  const w = W(), ws = curWs(w), tabs = wsTabs(w);
  const pins = tabs.filter(t => t.pinned), rest = tabs.filter(t => !t.pinned);
  $('#sidebar').innerHTML = `
    <div class="ws-head">
      <button class="ws-btn" ${w.kind === 'tor' ? 'disabled' : 'data-pop="ws" data-action="ws-pop" aria-haspopup="menu"'} aria-label="Workspace: ${esc(ws.name)}"><span class="dot" style="--c:${ws.color}"></span><span class="nm">${esc(ws.name)}</span>${w.kind === 'tor' ? '' : ico('chev', 'sm')}</button>
    </div>
    <button class="newtab" data-action="newtab" aria-label="New tab">${ico('plus')}<span>New tab</span></button>
    <div class="tablist" role="tablist" aria-label="Tabs in ${esc(ws.name)}" aria-orientation="vertical">
      ${pins.length ? `<div class="pins" role="presentation">${pins.map(t => tabHTML(t, w)).join('')}</div>` : ''}
      ${rest.map((t, i) => tabHTML(t, w, { n: i + 1 })).join('')}
    </div>
`;  /* no footer: the workspace switcher is at the top, the sidebar button in the toolbar and Settings in the menu (owner, 2026-12-29: simpler, like Chrome) */
}
function renderTabs() {
  const a = document.activeElement, id = a && a.classList && a.classList.contains('tab') ? a.dataset.id : null;
  renderTitlebar(); renderSidebar();
  if (id) { const n = $(`.tab[data-id="${id}"]`); if (n) n.focus(); }
  setTimeout(() => Object.values(wins).forEach(w => w.tabs.forEach(t => t.fresh = false)), 450);
}
function renderBar() {
  const w = W(), t = ft(), i = info(t.url), tor = w.kind === 'tor';
  const tier = i.internal ? S.fp : tierFor(w, i.host), mode = tor ? 'tor' : (curWs(w).proxy !== 'direct' || S.netMode === 'proxy' ? 'proxy' : 'direct');
  $('#protobar').innerHTML = `<div class="tags" role="group" aria-label="Workspaces">${wsList(w).map((x, n) => `<button class="tag" data-action="setws" data-id="${x.id}" aria-pressed="${x.id === w.ws}" aria-label="Workspace ${esc(x.name)}" ${tor ? 'disabled' : ''}>${tor ? 'tor' : n + 1}</button>`).join('')}</div><span class="sbtitle">${esc(t.title)}</span><span class="sp"></span><span class="seg-s">fp ${tier}</span><span class="seg-s">net ${mode}</span><span class="seg-s">trk ${t.blocked}</span><span class="seg-s">${new Date().toTimeString().slice(0, 5)}</span><button class="seg-s keys" data-action="help">? keys</button><span class="seg-s proto">prototype</span>`;
}
setInterval(() => { if ($('#protobar')) renderBar(); }, 30000);
function renderAll() { apply(); renderTabs(); renderToolbar(); renderViewport(); renderBar(); }

/* ---------- pages ---------- */
function pageHTML(w, t) {
  const i = info(t.url);
  if (i.internal) {
    if (i.host === 'start') return startPage(w);
    if (i.host === 'settings') return settingsPage(i.hash || 'privacy');
    if (i.host === 'search') return searchPage(w, i.q);
    return errorPage('That Painz page does not exist.');
  }
  if (i.host.endsWith('.onion') && w.kind !== 'tor') return onionBlocked();
  const s = SITES[i.host];
  if (!s) return errorPage(`We can't find ${esc(i.host)}`, true);
  if (s.fragile && tierFor(w, i.host) === 'torlevel') return `<div class="site"><div class="broken"><div class="e">${ico('info')}</div><h1>We couldn't verify your browser</h1><p>This bank checks your screen size, time zone and fonts. Your protection level hides them, so the site thinks something is wrong.</p><p><small>Error 4031, ${esc(i.host)} (demo of a site broken by strong fingerprint protection)</small></p></div></div>`;
  return siteHTML(s, i.host);
}
const nav = (u, txt) => `<a href="#" data-nav="${u}">${txt}</a>`;
function errorPage(msg, sites) {
  return `<div class="err"><div class="big">${ico('search')}</div><h1>${msg}</h1><p class="muted">This prototype only knows a few demo sites.</p>${sites ? `<p>${Object.keys(SITES).filter(h => !h.endsWith('.onion')).map(h => nav('https://' + h + '/', h)).join(' · ')}</p>` : ''}</div>`;
}
function onionBlocked() {
  return `<div class="err"><div class="big">${ico('onion')}</div><h1>This is an onion address</h1><p class="muted">Onion sites only open in a Tor window. Your normal window sends nothing to the Tor network.</p>${S.onion ? '<button class="btn primary" data-action="newtor">Open a Tor window</button>' : '<p>Onion and Tor features are switched off.</p><button class="btn primary" data-nav="painz://settings#network">Turn them on in Settings</button>'}</div>`;
}
function startPage(w) {
  const tor = w.kind === 'tor', engs = ENG.concat(S.onion ? ONIONENG : []);
  const tiles = [['daily-planet.example', 'Daily Planet', 'D', '#c0392b'], ['wiki.example', 'Open Wiki', 'W', '#2b6cb0'], ['shop.example', 'Corner Shop', 'C', '#d97706'], ['bank.example', 'Northstar', 'N', '#0f766e']];
  if (tor && S.onion) tiles.push(['demolibrary3q9x.onion', 'Demo Library', 'L', '#8b5cf6']);
  return `<div class="start"><div class="logo big">${logoSVG(true)}</div><h1>${tor ? 'Tor window' : 'Painz'}</h1><p class="sub">${tor ? 'Nothing here is saved. Your traffic goes through three Tor relays.' : 'Private by default. Nothing on this page comes from the internet.'}</p>
    <form class="sbox" data-form="search" role="search">${ico('search')}<input name="q" aria-label="Search the web" placeholder="Search with ${esc(S.engine)}" autocomplete="off">${ddBtn('startEng', engs, S.engine, v => { S.engine = v; save(); renderToolbar(); renderViewport(); }, 'Search engine')}<button class="btn primary" type="submit">Search</button></form>
    <div class="tiles">${tiles.map(x => `<a class="tile" href="#" data-nav="${x[0].endsWith('.onion') ? 'http://' : 'https://'}${x[0]}/"><span class="fav" style="--fc:${x[3]}">${x[2]}</span><span>${x[1]}</span></a>`).join('')}<a class="tile" href="#" data-nav="painz://settings"><span class="fav" style="--fc:var(--accent);color:var(--accent-ink)">S</span><span>Settings</span></a></div>
    ${fetchBlock(w)}</div>`;
}
function fetchBlock(w) {
  const tor = w.kind === 'tor', net = curWs(w).proxy !== 'direct' || S.netMode === 'proxy' ? 'proxy' : 'direct';
  const rows = tor ? [['mode', 'tor · 3 relays'], ['saved', 'nothing'], ['storage', 'none, ever'], ['telemetry', 'none, by design']]
    : [['engine', 'gecko · esr 153.9'], ['base', 'firefox esr, forked'], ['net', net], ['trackers', stats.blocked.toLocaleString() + ' (example)'], ['telemetry', 'none, by design'], ['theme', (PRESETS[S.preset] || { name: 'custom' }).name.toLowerCase()], ['tabs', w.tabs.length + ' · ' + curWs(w).name.toLowerCase()]];
  const pal = ['--accent-text', '--danger-text', '--warn-text', '--ok-text', '--tor', '--text', '--dim', '--bstrong'];
  return `<div class="fetch edge" role="group" aria-label="Browser summary"><div class="logo">${logoSVG()}</div><div><div class="hd">painz@${tor ? 'tor' : 'browser'}</div><dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl><div class="pal" aria-hidden="true">${pal.map(c => `<i style="--c:var(${c})"></i>`).join('')}</div></div></div>`;
}
function searchPage(w, q) {
  const onionOK = w.kind === 'tor' && S.onion, items = [['daily-planet.example', 'Council approves 40 km of bike lanes', 'Daily Planet'], ['wiki.example', 'Bicycle: Open Wiki', 'Open Wiki'], ['shop.example', 'Bike locks and lights', 'Corner Shop'], ['bank.example', 'Northstar Bank: sign in', 'Northstar']];
  if (onionOK) items.splice(1, 0, ['demolibrary3q9x.onion', 'Demo Library: free books (onion service)', 'onion']);
  return `<div class="res"><p class="muted">Results for <b>${esc(q)}</b> from ${esc(S.engine)}. <small>(Fake results. Suggestions and results never leave this prototype.)</small></p>${items.map(x => `<article><a href="#" data-nav="${x[0].endsWith('.onion') ? 'http' : 'https'}://${x[0]}/">${esc(x[1])}</a><cite>${x[0]}</cite><div class="muted">A short snippet about ${esc(q || 'this topic')} would go here.</div></article>`).join('')}</div>`;
}

/* ---------- viewport ---------- */
function bannerFor(w, t, pane) {
  const i = info(t.url); if (i.internal) return '';
  const s = SITES[i.host];
  if (s && s.fragile && tierFor(w, i.host) === 'torlevel') return `<div class="banner" role="alert">${ico('info')}<span><b>This site may be broken by your protection level.</b> Try a lower level for ${esc(i.host)} only.</span><span class="sp"></span>${w.kind === 'tor' ? '<button class="btn sm" data-action="newnormal" data-id="' + t.id + '">Open in normal window</button>' : `<button class="btn sm primary" data-action="lower" data-host="${esc(i.host)}">Use Standard here</button>`}</div>`;
  if (w.kind === 'normal' && over[i.host] && over[i.host].off) return `<div class="banner">${ico('shield')}<span>Protections are <b>off</b> for ${esc(i.host)}.</span><span class="sp"></span><button class="btn sm" data-action="protect" data-host="${esc(i.host)}">Turn back on</button></div>`;
  if (w.kind === 'tor' && !i.host.endsWith('.onion')) return `<div class="banner tor">${ico('onion')}<span>Loaded through Tor. Pages can be slower, and some sites show CAPTCHAs.</span></div>`;
  return '';
}
function renderViewport() {
  const w = W(), L = tabById(w, w.active), R = w.split ? tabById(w, w.split) : null;
  const one = (t, p) => `<section class="pane ${w.pane === p ? 'focus' : ''}" data-pane="${p}" ${p === 'L' && R ? `style="flex:0 0 ${w.pct}%"` : ''} aria-label="${p === 'L' ? 'Left' : 'Right'} pane">
    ${R ? `<div class="pane-bar">${favHTML(t)}<span class="t">${esc(t.title)}</span>${p === 'R' ? `<button class="tb" style="width:24px;height:24px" data-action="split" aria-label="Close split view">${ico('x', 'sm')}</button>` : ''}</div>` : ''}
    ${bannerFor(w, t, p)}<div class="scroll ${fxReveal ? 'reveal' : ''}">${pageHTML(w, t)}</div></section>`;
  $('#viewport').innerHTML = one(L, 'L') + (R ? '<div class="divider" role="separator" aria-orientation="vertical" aria-label="Resize split" tabindex="0"></div>' + one(R, 'R') : ''); fxReveal = false;
}

/* ---------- settings page ---------- */
const SECS = [['privacy', 'shield', 'Privacy & security'], ['network', 'net', 'Network & Tor'], ['appearance', 'pal', 'Appearance'], ['access', 'eye', 'Accessibility'], ['search', 'search', 'Search'], ['workspaces', 'lay', 'Workspaces'], ['ext', 'box', 'Extensions'], ['sync', 'sync', 'Sync & data'], ['about', 'info', 'About']];
const swRow = (k, l, d, dis) => `<div class="setrow"><div class="l"><b>${l}</b><span>${d}</span></div>${swBtn(k, l, S[k], dis)}</div>`;
const selRow = (k, l, d, opts) => `<div class="setrow"><div class="l"><b>${l}</b><span>${d}</span></div>${ddBtn(k, opts, S[k], v => setVal(k, v, true), l)}</div>`;
const rngRow = (k, l, d, min, max, step, unit) => `<div class="setrow"><div class="l"><b>${l}</b><span>${d}</span></div><span style="display:flex;gap:14px;align-items:center">${slBtn(k, S[k], min, max, step, l)}<span class="mono" style="min-width:56px;text-align:right" id="o-${k}">${S[k]}${unit}</span></span></div>`;

function ratiosHTML() {
  const th = resolvedTheme(); if (th === 'hc') return '<span class="ratio ok">High contrast: colours are fixed to meet AAA</span>';
  const surf = surf3(), ink = inkFor(S.accent), a = contrast(S.accent, ink), b = contrast(ensure(S.accent, surf, 4.5), surf), c = contrast(S.accent, surf);
  const r = (n, v, min) => `<span class="ratio ${v >= min ? 'ok' : 'bad'}">${v >= min ? ico('check', 'sm') : ico('info', 'sm')} ${n} ${v.toFixed(1)}:1</span>`;
  return `${r('Button text', a, 4.5)} ${r('Accent text (auto-adjusted)', b, 4.5)} ${r('Accent shape vs background', c, 3)}`;
}
function themeJSON() { return JSON.stringify({ name: 'My theme', base: S.theme, accent: S.accent, radius: S.radius, density: S.density, fontSize: S.fs }, null, 2); }

function settingsPage(sec) {
  const nav2 = `<nav class="snav" aria-label="Settings sections"><h2 class="sr-only">Settings</h2>${SECS.map((s, i) => `<a href="#" data-nav="painz://settings#${s[0]}" ${s[0] === sec ? 'aria-current="page"' : ''}><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="lbl">${s[2]}</span></a>`).join('')}</nav>`;
  let b = '';
  if (sec === 'privacy') b = `<h1>Privacy & security</h1><p class="muted">Order of priority when things conflict: security, privacy, compatibility, looks.</p>
    <div class="card"><h3>Fingerprint protection</h3><p>How much your browser hides about your device. Higher levels break more sites, and you can lower them per site.</p>
      <div class="tiers" role="radiogroup" aria-label="Fingerprint protection level">${[['standard', 'Standard', 'Blocks known fingerprinting scripts. Sites work normally.', 'Recommended'], ['strict', 'Strict', 'Also hides canvas, fonts and hardware details. Some sites ask you to verify.', 'May break a few sites'], ['torlevel', 'Tor-level', 'Every user looks the same: fixed window size, UTC time, no WebGL.', 'Breaks many sites']].map(t => `<button type="button" class="tier edge" role="radio" aria-checked="${S.fp === t[0]}" data-rad="fp" data-v="${t[0]}"><b>${t[1]}</b><span>${t[2]}</span><em>${t[3]}</em></button>`).join('')}</div></div>
    <div class="card"><h3>Blocking</h3>${swRow('https', 'HTTPS-only mode', 'Warn before opening sites without encryption.')}${swRow('gpc', 'Send Global Privacy Control', 'Tells sites not to sell or share your data.')}
      <div class="setrow"><div class="l"><b>Trackers and ads</b><span>uBlock Origin (bundled) and strict tracking protection. Cookies are split per site.</span></div><span class="pill-lock">${ico('check', 'sm')} On</span></div>
      <div class="setrow"><div class="l"><b>Malicious-site protection</b><span>Off. Painz does not ask any company whether a site is dangerous, so nothing about the sites you visit is sent for that. It also means a known phishing page will not be flagged.</span></div><span class="pill-lock">${ico('lock', 'sm')} Off</span></div></div>
    <div class="card"><h3>Data collection</h3><div class="setrow"><div class="l"><b>Telemetry</b><span>Painz never collects usage data. This cannot be switched on.</span></div><span class="pill-lock">${ico('lock', 'sm')} Off, locked</span></div>
      ${selRow('crash', 'Crash reports', 'Never sent automatically. You choose each time.', [['ask', 'Ask me each time'], ['never', 'Never ask']])}</div>
    <div class="card"><h3>Burn</h3><p>The flame button erases what you choose in one step. Choose its defaults.</p>${swRow('burnHist', 'History', '')}${swRow('burnCook', 'Cookies and site data', '')}${swRow('burnCache', 'Cache', '')}${swRow('burnTabs', 'Open tabs and Tor window', '')}</div>`;
  if (sec === 'network') b = `<h1>Network & Tor</h1><p class="muted">Three ways to connect: direct, through your own proxy or VPN, or through Tor.</p>
    <div class="card"><h3>Onion and Tor features</h3><p>Off by default. When on: the New Tor window command, onion addresses, and onion search engines appear.</p>${swRow('onion', 'Enable Onion & Tor features', 'Adds a Tor window and the hidden search engines.')}
      ${S.onion ? `<div class="setrow"><div class="l"><b>Open a Tor window now</b><span>Private, leaves no trace, goes through three relays.</span></div><button class="btn primary" data-action="newtor">${ico('onion', 'sm')} New Tor window</button></div>${selRow('bridge', 'Bridges', 'Use if Tor is blocked where you are.', [['none', 'None (direct to Tor)'], ['obfs4', 'obfs4'], ['snowflake', 'Snowflake']])}` : ''}</div>
    <div class="card"><h3>Normal windows</h3>${selRow('netMode', 'Default connection', 'Used by every workspace unless it has its own.', [['direct', 'Direct'], ['proxy', 'Custom proxy / VPN']])}
      ${proxies.map(p => `<div class="srow"><span class="grow"><b>${esc(p.name)}</b> <span class="muted">${esc(p.type)} · ${esc(p.addr)}</span></span><button class="btn sm" data-action="delproxy" data-name="${esc(p.name)}">Remove</button></div>`).join('') || '<p class="muted">No proxy profiles yet.</p>'}
      <form class="srow" data-form="proxy"><span class="field edge"><input name="name" placeholder="Name" aria-label="Proxy name" data-req></span>${ddBtn('ptype', ['SOCKS5', 'HTTP'], proxyType, v => { proxyType = v; const b = $('[data-dd=ptype]'); if (b) b.firstElementChild.textContent = v; }, 'Type')}<span class="field edge grow"><input name="addr" placeholder="host:port" aria-label="Address" data-req></span><button class="btn sm primary" type="submit">Add</button></form></div>
    <div class="card"><h3>DNS and leaks</h3>${swRow('doh', 'Encrypted DNS (DNS over HTTPS)', 'Hides which sites you look up from your network.')}${selRow('dohProv', 'DNS provider', '', ['Quad9', 'Cloudflare', 'Mullvad', 'NextDNS'])}${swRow('webrtc', 'Block WebRTC local address leaks', 'Stops sites from learning your local network address.')}</div>`;
  if (sec === 'appearance') b = `<h1>Appearance</h1><p class="muted">Changes apply live. Every colour you pick is checked against WCAG 2.2 AA.</p>
    <div class="card"><h3>Effects</h3><p>The finish of the toolbar and the sidebar.</p><div role="radiogroup" aria-label="Effect">${[['flat', 'Flat'], ['gradient', 'Gradient'], ['shine', 'Shine'], ['metal', 'Metal']].map(([v, n]) => `<button type="button" class="rad" role="radio" aria-checked="${(S.effect || 'flat') === v}" data-rad="effect" data-v="${v}"><i></i><span class="grow">${n}</span></button>`).join('')}</div></div>
    <div class="card"><h3>Themes</h3><div class="presets">${Object.entries(PRESETS).map(([k, p]) => `<button class="preset" data-action="preset" data-id="${k}" aria-pressed="${S.preset === k}" style="--p1:${p.p1};--p2:${p.p2}"><i></i><b>${p.name}</b></button>`).join('')}</div></div>
    <div class="card"><h3>Customize</h3>${selRow('theme', 'Colour mode', 'Auto follows your system.', [['auto', 'Auto'], ['dark', 'Dark'], ['light', 'Light'], ['hc', 'High contrast']])}
      <div class="setrow"><div class="l"><b>Accent colour</b><span>Pick one, or choose your own.</span></div><div class="swatches" role="group" aria-label="Accent colour">${SWATCHES.map(c => `<button class="swatch" style="--c:${c}" data-action="accent" data-c="${c}" aria-label="Accent ${c}" aria-pressed="${S.accent.toLowerCase() === c}"></button>`).join('')}<button type="button" class="cbtn edge" data-cpick aria-haspopup="dialog" aria-label="Custom accent colour" style="--cv:${S.accent}"><i></i>${S.accent}</button></div></div>
      <div class="setrow"><div class="l"><b>Contrast check</b><span>Text is auto-adjusted if your accent is too light or dark.</span></div><div id="ratios" style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${ratiosHTML()}</div></div>
      ${rngRow('radius', 'Cut size', 'How sharply corners are cut.', 0, 16, 1, ' px')}${rngRow('fs', 'Interface text size', '', 12, 20, 1, ' px')}${selRow('density', 'Density', '', [['comfortable', 'Comfortable'], ['compact', 'Compact']])}</div>
    <div class="card"><h3>Tabs and layout</h3>${selRow('layout', 'Tab layout', 'Vertical tabs use a sidebar. Horizontal is the classic strip. (Alt+Shift+V)', [['vertical', 'Vertical sidebar'], ['horizontal', 'Horizontal strip']])}${swRow('collapsed', 'Collapse sidebar to icons', 'Vertical layout only.')}</div>
    <div class="card"><h3>Share your theme</h3><p>Themes are a small file. Copy it, send it, paste one in later.</p><pre class="code" id="themejson" tabindex="0" aria-label="Theme file">${esc(themeJSON())}</pre><p><button class="btn sm" data-action="copytheme">Copy theme</button></p></div>`;
  if (sec === 'access') b = `<h1>Accessibility</h1><p class="muted">Painz keeps everything Firefox does for screen readers, keyboard use and zoom. These add to it.</p>
    <div class="card"><h3>Vision</h3>${swRow('reduce', 'Reduce motion', 'Turns off animations and transitions.')}${swRow('dys', 'Dyslexia-friendly interface font', 'Uses a more distinct font in browser menus and tabs.')}${rngRow('zoom', 'Default page zoom', '', 50, 300, 10, '%')}${selRow('theme', 'High contrast', 'Pick "High contrast" for maximum contrast (AAA).', [['auto', 'Off (Auto)'], ['dark', 'Off (Dark)'], ['light', 'Off (Light)'], ['hc', 'High contrast']])}</div>
    <div class="card"><h3>Keyboard and screen readers</h3>${swRow('strongFocus', 'Always show strong focus rings', 'On. Cannot be switched off for browser controls.', true)}${swRow('caret', 'Caret browsing', 'Move through pages with the keyboard cursor (F7).')}${selRow('announce', 'Screen reader announcements', 'How much Painz says about tab and page changes.', [['quiet', 'Quiet'], ['normal', 'Normal'], ['verbose', 'Verbose']])}
      <div class="setrow"><div class="l"><b>Keyboard shortcuts</b><span>Every action is reachable by keyboard and from the command palette (Ctrl+K).</span></div><button class="btn" data-action="help">${ico('kbd', 'sm')} Show shortcuts</button></div></div>
    <div class="card"><h3>Standard</h3><p>The browser's own interface is built to WCAG 2.2 AA, checked with automated tests and with NVDA and Narrator before each release. Web pages are only as accessible as their authors made them.</p></div>`;
  if (sec === 'search') b = `<h1>Search</h1><p class="muted">Suggestions come from your own history only. Nothing you type is sent while you type.</p>
    <div class="card"><h3>Default search engine</h3><div role="radiogroup" aria-label="Default search engine">${ENG.map(e => `<button type="button" class="rad" role="radio" aria-checked="${S.engine === e}" data-rad="engine" data-v="${esc(e)}"><i></i>${engLogo(e, 18)}<span class="grow">${esc(e)}</span></button>`).join('')}</div></div>
    ${S.onion ? `<div class="card"><h3>Onion search engines <span class="tagonion">ONION</span></h3><p>Shown only because Onion & Tor features are on. They work in Tor windows.</p><div role="radiogroup" aria-label="Onion search engines">${ONIONENG.map(e => `<button type="button" class="rad" role="radio" aria-checked="${S.engine === e}" data-rad="engine" data-v="${esc(e)}"><i></i><span class="grow">${esc(e)}</span></button>`).join('')}</div></div>` : `<div class="card"><h3>More engines</h3><p class="muted">Some engines are hidden. Turn on Onion & Tor features in <a href="#" data-nav="painz://settings#network">Network & Tor</a> to see them.</p></div>`}`;
  if (sec === 'workspaces') b = `<h1>Workspaces</h1><p class="muted">Each workspace has its own cookies and logins, so work and personal never mix.</p><div class="card">${WSL.map(x => `<div class="srow"><span class="dot" style="--c:${x.color}"></span><span class="field edge grow"><input data-wsname="${x.id}" value="${esc(x.name)}" aria-label="Name of workspace ${esc(x.name)}"></span>${ddBtn('wsp-' + x.id, [['direct', 'Direct']].concat(proxies.map(p => [p.name, p.name])), x.proxy, v => { x.proxy = v; renderAll(); }, 'Connection for ' + x.name)}<button class="btn sm" data-action="delws" data-id="${x.id}" ${WSL.length < 2 ? 'disabled' : ''}>Delete</button></div>`).join('')}<p><button class="btn" data-action="newws">${ico('plus', 'sm')} New workspace</button></p></div>`;
  if (sec === 'ext') b = `<h1>Extensions</h1><div class="card"><div class="srow"><span class="fav" style="--fc:#800000">u</span><span class="grow"><b>uBlock Origin</b> <span class="muted">bundled · verified</span><br><small class="muted">Blocks ads and trackers. Cannot be removed, can be paused per site.</small></span><span class="pill-lock">${ico('check', 'sm')} On</span></div><div class="srow"><span class="fav" style="--fc:#175ddc">B</span><span class="grow"><b>Bitwarden</b> <span class="muted">from addons.mozilla.org</span></span><button class="btn sm">Remove</button></div></div><p><button class="btn">${ico('plus', 'sm')} Find add-ons (addons.mozilla.org)</button></p>`;
  if (sec === 'sync') b = `<h1>Sync & data</h1><div class="card"><h3>Sync across devices</h3><p>Coming later. When it arrives it will be end-to-end encrypted and self-hostable. Nothing syncs today.</p><button class="btn" disabled>Not available yet</button></div><div class="card"><h3>Passwords</h3><p>Stored on this device, encrypted. Set a master password to lock them. Bitwarden also works.</p><button class="btn">Manage passwords</button></div><div class="card"><h3>Import</h3><p>Bring bookmarks and logins from Chrome, Firefox or Brave.</p><button class="btn">${ico('dl', 'sm')} Import…</button></div>`;
  if (sec === 'about') b = `<h1>About Painz</h1><div class="logo big" style="margin:16px 0">${logoSVG(true)}</div><div class="card"><p><b>Painz Browser</b> prototype · not a real browser</p><p class="muted">Planned base: Firefox ESR 153.9.0. Free software under GPLv3. Created by Atharva Patil, P4inz Interactive Labs.</p><p class="muted">Not affiliated with or endorsed by Mozilla.</p></div>`;
  const si = SECS.findIndex(s => s[0] === sec); b = b.replace('<h1>', `<h1><span class="idx">${String(si + 1).padStart(2, '0')} / ${esc((SECS[si] || [])[2] || '')}</span>`);
  return `<div class="settings">${nav2}<div class="sbody">${b}</div></div>`;
}

/* ---------- popups ---------- */
const pop = $('#popup'); let popFn = null, popAnchor = null;
function openPop(anchor, fn, at) {
  popFn = fn; popAnchor = anchor; pop.className = ''; pop.style.minWidth = ''; pop.innerHTML = fn(); pop.hidden = false; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', (anchor.getAttribute('aria-label') || 'Menu').replace(/^(Connection|Protection panel).*/, '$1'));
  const r = at || anchor.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
  pop.style.left = Math.max(8, Math.min(innerWidth - pw - 8, at ? at.left : r.right - pw)) + 'px';
  pop.style.top = Math.max(8, Math.min(innerHeight - ph - 8, (at ? at.top : r.bottom) + 8)) + 'px';
  const f = $('button:not(:disabled),input,select', pop); if (f && !at) f.focus(); else if (at) pop.setAttribute('tabindex', '-1');
}
function refreshPop() { if (!pop.hidden && popFn) { const y = pop.scrollTop; pop.innerHTML = popFn(); pop.scrollTop = y; const b = $('[data-keep]', pop); if (b) b.focus(); } }
function closePop(ret = true) { if (pop.hidden) return; $$('[data-dd][aria-expanded=true]').forEach(b => b.setAttribute('aria-expanded', 'false')); pop.hidden = true; popFn = null; if (ret && popAnchor && document.contains(popAnchor)) popAnchor.focus(); }
const mi = (action, label, kb, extra = '', icon = '') => `<button class="menu-item" role="menuitem" data-action="${action}" ${extra}>${icon ? ico(icon, 'sm') : ''}<span>${label}</span>${kb ? `<span class="kb">${kb}</span>` : ''}</button>`;

function shieldPopHTML() {
  const w = W(), t = ft(), i = info(t.url);
  if (i.internal) return `<h3>Painz page</h3><p class="muted">This page is part of the browser. It makes no network requests and nothing on it is tracked.</p>`;
  const s = SITES[i.host], on = protOn(w, i.host), tier = tierFor(w, i.host), lock = w.kind === 'tor';
  const trk = s && on ? s.trackers : [];
  return `<h3>${esc(i.host)}</h3>
    <div class="row"><span class="big">${t.blocked}</span><span class="muted">trackers and ads blocked on this page (example numbers in this preview)</span></div>
    ${trk.length ? trk.map(x => `<div class="trk"><span>${esc(x[0])} <span class="muted">· ${x[1]}</span></span><b>${x[2]}</b></div>`).join('') : `<p class="muted">${on ? 'No trackers found on this page.' : 'Protections are off for this site.'}</p>`}
    <div class="sep"></div>
    <div class="row" style="justify-content:space-between"><b id="fpl">Fingerprint protection</b>${lock ? `<span class="pill-lock">${ico('lock', 'sm')} Locked</span>` : ''}</div>
    <div class="seg" role="radiogroup" aria-labelledby="fpl">${[['standard', 'Standard'], ['strict', 'Strict'], ['torlevel', 'Tor-level']].map(x => `<button role="radio" aria-checked="${tier === x[0]}" data-action="tier" data-host="${esc(i.host)}" data-v="${x[0]}" ${lock ? 'disabled' : ''} ${tier === x[0] ? 'data-keep' : ''}>${x[1]}</button>`).join('')}</div>
    <p class="muted" style="font-size:.85em;margin:6px 0 0">${lock ? 'Tor windows always use the highest level.' : i.host && over[i.host] && over[i.host].tier ? 'Set for this site only.' : 'Using your default. Changing it here affects only this site.'}</p>
    <div class="sep"></div>
    ${lock ? '' : `<div class="check">${chkBtn('siteprot', on, 'Protections on for this site').replace('data-chk="siteprot"', 'data-action="siteprot2" data-host="' + esc(i.host) + '"')}<span><b>Protections on for this site</b><br><span class="muted">Turn off only if the site does not work.</span></span></div>`}
    <div class="row muted" style="font-size:.85em">${ico('lock', 'sm')} Cookies are kept separate for each site.</div>`;
}
function circuit() {
  const t = ft(), host = info(t.url).host, base = hue(host + circuitN);
  const c = n => COUNTRIES[(base + n * 3) % COUNTRIES.length];
  return [['This browser', 'You'], [c(0), 'Entry relay'], [c(1), 'Middle relay'], [host.endsWith('.onion') ? 'Rendezvous point' : c(2), host.endsWith('.onion') ? 'Meets the onion service' : 'Exit relay'], [host || 'New tab', host.endsWith('.onion') ? 'Onion service' : 'Website']];
}
function connPopHTML() {
  const w = W();
  if (w.kind === 'tor') return `<h3>${ico('onion', 'sm')} Connected through Tor</h3><p class="muted">Sites see the exit relay, not your address.</p><div class="circuit">${circuit().map(n => `<div class="node"><span class="pin"></span><span><b>${esc(n[0])}</b><br><span class="muted">${n[1]}</span></span></div>`).join('')}</div>
    <button class="menu-item" data-action="newcircuit" data-keep>${ico('reload', 'sm')} New circuit for this site</button><button class="menu-item" data-action="newidentity">${ico('flame', 'sm')} New identity (closes all Tor tabs)</button>`;
  const ws = curWs(w), eff = ws.proxy !== 'direct' ? ws.proxy : (S.netMode === 'proxy' ? (proxies[0] || {}).name : 'direct');
  return `<h3>Connection</h3><p class="muted">Workspace <b>${esc(ws.name)}</b> connects ${eff === 'direct' ? '<b>directly</b>. Websites see your real address.' : `through <b>${esc(eff)}</b>.`}</p>
    <p class="muted" style="font-size:.88em">Change this per workspace in <a href="#" data-nav="painz://settings#workspaces">Settings</a>.</p><div class="sep"></div>
    ${S.onion ? mi('newtor', 'Open a Tor window', '', 'data-keep', 'onion') : `<p class="muted">Tor is off. <a href="#" data-nav="painz://settings#network">Turn on Onion & Tor features</a>.</p>`}`;
}
function wsPopHTML() {
  const w = W();
  return `<h3>Workspaces</h3><div role="menu">${WSL.map(x => `<button class="menu-item" role="menuitemradio" aria-checked="${x.id === w.ws}" data-action="setws" data-id="${x.id}"><span class="dot" style="--c:${x.color}"></span><span>${esc(x.name)}</span><span class="kb">${w.tabs.filter(t => t.ws === x.id).length} tabs ${x.id === w.ws ? ico('check', 'sm') : ''}</span></button>`).join('')}</div><div class="sep"></div>${mi('newws', 'New workspace', '', '', 'plus')}${mi('settings-ws', 'Manage workspaces', '', '', 'gear')}`;
}
function menuPopHTML() {
  const o = S.onion;
  return `<div role="menu" aria-label="Main menu">${mi('newtab', 'New tab', 'Alt+T', '', 'plus')}${mi('newnormal', 'New window', '', '', 'globe')}${o ? mi('newtor', 'New Tor window', '', '', 'onion') : `<button class="menu-item" disabled>${ico('onion', 'sm')}<span>New Tor window</span><span class="kb">off in settings</span></button>`}<div class="sep"></div>${mi('burn', 'Burn everything…', 'Alt+B', '', 'flame')}${mi('split', 'Split view', 'Alt+S', '', 'split')}${mi('layout', 'Switch tab layout', 'Alt+Shift+V', '', 'lay')}<div class="sep"></div>${mi('settings', 'Settings', '', '', 'gear')}${mi('palette', 'Command palette', 'Ctrl+K', '', 'search')}${mi('help', 'Keyboard shortcuts', '?', '', 'kbd')}</div>`;
}
function extPopHTML() {
  const t = ft();
  return `<h3>Extensions</h3><div class="srow"><span class="fav" style="--fc:#800000">u</span><span class="grow"><b>uBlock Origin</b><br><span class="muted">${t.blocked} blocked here</span></span><span class="pill-lock">On</span></div><div class="srow"><span class="fav" style="--fc:#175ddc">B</span><span class="grow"><b>Bitwarden</b></span></div><div class="sep"></div>${mi('settings-ext', 'Manage extensions', '', '', 'gear')}`;
}
function tabMenuHTML(id) {
  const w = W(), t = tabById(w, id); if (!t) return '';
  return `<div role="menu" aria-label="Tab menu">${mi('pin', t.pinned ? 'Unpin tab' : 'Pin tab', '', `data-id="${id}"`, 'pin')}${mi('dup', 'Duplicate', '', `data-id="${id}"`)}${mi('opensplit', 'Open in split view', '', `data-id="${id}"`, 'split')}
  ${w.kind === 'tor' ? '' : '<div class="sep"></div><div class="muted" style="padding:2px 10px;font-size:.85em">Move to workspace</div>' + WSL.filter(x => x.id !== t.ws).map(x => `<button class="menu-item" role="menuitem" data-action="movews" data-id="${id}" data-ws="${x.id}"><span class="dot" style="--c:${x.color}"></span>${esc(x.name)}</button>`).join('')}
  <div class="sep"></div>${mi('closeothers', 'Close other tabs', '', `data-id="${id}"`)}${mi('closetab', 'Close tab', '', `data-id="${id}"`, 'x')}</div>`;
}

/* ---------- omnibox ---------- */
let sugIdx = -1, sugItems = [];
function bindOmni() {
  const box = $('#omnibox'), sug = $('#sug'); if (!box) return;
  const hide = () => { sug.hidden = true; box.setAttribute('aria-expanded', 'false'); sugIdx = -1; };
  const draw = () => {
    const q = box.value.trim().toLowerCase(), w = W();
    sugItems = [];
    if (q) sugItems.push({ label: `Search ${S.engine} for “${box.value.trim()}”`, sub: 'search', url: normalize(/\s/.test(box.value.trim()) ? box.value.trim() : 'painz://search?q=' + encodeURIComponent(box.value.trim())) });
    const pool = (w.kind === 'tor' ? [] : hist).concat(w.tabs.map(t => ({ url: t.url, title: t.title })));
    const seen = new Set(); pool.forEach(h => { if (!info(h.url).internal && (h.title + h.url).toLowerCase().includes(q) && !seen.has(h.url) && sugItems.length < 6) { seen.add(h.url); sugItems.push({ label: h.title, sub: h.url.replace(/^https?:\/\//, ''), url: h.url }); } });
    sug.innerHTML = sugItems.map((s, i) => `<div role="option" id="so${i}" data-i="${i}" aria-selected="${i === sugIdx}"><span>${esc(s.label)}</span><small>${esc(s.sub)}</small></div>`).join('') + `<div class="note">${w.kind === 'tor' ? 'Nothing is remembered in a Tor window.' : 'Suggestions come from your history on this device. Nothing is sent while you type.'}</div>`;
    sug.hidden = !sugItems.length; box.setAttribute('aria-expanded', String(!sug.hidden));
  };
  const commit = url => { hide(); navigate(url); $('#viewport').focus(); };
  box.addEventListener('focus', () => box.select());
  box.addEventListener('input', () => { sugIdx = -1; draw(); });
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (sug.hidden) draw(); sugIdx = (sugIdx + (e.key === 'ArrowDown' ? 1 : -1) + sugItems.length) % sugItems.length; $$('[role=option]', sug).forEach((o, i) => o.setAttribute('aria-selected', i === sugIdx)); box.setAttribute('aria-activedescendant', 'so' + sugIdx); }
    else if (e.key === 'Enter') { e.preventDefault(); commit(sugIdx >= 0 ? sugItems[sugIdx].url : normalize(box.value)); }
    else if (e.key === 'Escape') { hide(); box.value = dispURL(ft()); }
  });
  sug.addEventListener('mousedown', e => { const o = e.target.closest('[role=option]'); if (o) { e.preventDefault(); commit(sugItems[+o.dataset.i].url); } });
  box.addEventListener('blur', () => setTimeout(hide, 120));
}
function navigate(url, tab) {
  const w = W(), t = tab || ft(); go(w, t, url); fxReveal = true; fxCrack(); renderAll();
  say(`${t.title} loaded` + (t.blocked ? `, ${t.blocked} trackers blocked` : ''));
}

/* ---------- tab ops ---------- */
function newTab(url = 'painz://start') { const w = W(), t = mkTab(w, url); t.fresh = true; if (w.split && w.pane === 'R') w.split = t.id; else w.active = t.id; renderAll(); if (url === 'painz://start') setTimeout(() => ($('.sbox input') || $('#omnibox')).focus(), 0); say('New tab'); return t; }
function closeTab(id) {
  const w = W(), t = tabById(w, id); if (!t) return;
  const sib = wsTabs(w), idx = sib.indexOf(t);
  w.tabs.splice(w.tabs.indexOf(t), 1);
  const left = wsTabs(w);
  if (!left.length) { if (w.kind === 'tor' || w.tabs.length === 0 || true) mkTab(w, 'painz://start'); }
  const next = wsTabs(w)[Math.min(idx, wsTabs(w).length - 1)];
  if (w.active === id) w.active = next.id;
  if (w.split === id) { w.split = null; w.pane = 'L'; }
  renderAll(); say(`Closed ${t.title}`);
}
function selectTab(id) { const w = W(); if (w.split && w.pane === 'R') w.split = id; else w.active = id; renderAll(); say(`${tabById(w, id).title}, tab selected`); }
function setWs(id) { const w = W(); if (w.kind === 'tor') return; w.ws = id; if (!wsTabs(w).length) mkTab(w, 'painz://start'); if (!wsTabs(w).includes(tabById(w, w.active))) w.active = wsTabs(w)[0].id; w.split = null; w.pane = 'L'; closePop(false); renderAll(); say('Workspace ' + curWs(w).name); }
function toggleSplit() { const w = W(); if (w.split) { w.split = null; w.pane = 'L'; toast('Split view closed'); } else { const o = wsTabs(w).find(t => t.id !== w.active) || mkTab(w, 'painz://start'); w.split = o.id; w.pane = 'R'; toast('Split view: click a tab to load it in the focused side'); } renderAll(); }
function newTor() {
  if (!S.onion) return toast('Turn on Onion & Tor features in Settings first');
  if (!wins.tor) wins.tor = mkWin('tor'); cur = 'tor'; closePop(false); renderAll(); toast('Tor window opened. Nothing here is saved.');
}
function newNormalFrom(id) { const w = W(), t = id && tabById(w, +id); cur = 'normal'; closePop(false); if (t) mkTab(wins.normal, t.url), wins.normal.active = wins.normal.tabs[wins.normal.tabs.length - 1].id; renderAll(); }

/* ---------- burn ---------- */
function burnDialog() {
  const n = Object.values(wins).reduce((a, w) => a + w.tabs.length, 0);
  openModal(`<h2 id="burn-title">${ico('flame')} Burn everything?</h2><p class="muted">This closes your tabs and erases what you tick. It cannot be undone.</p>
  ${[['burnTabs', `Open tabs (${n}) and the Tor window`], ['burnHist', 'History'], ['burnCook', 'Cookies and site data'], ['burnCache', 'Cache']].map(x => `<div class="check">${chkBtn(x[0], S[x[0]], x[1])}<span>${x[1]}</span></div>`).join('')}
  <p class="muted" style="font-size:.88em">Passwords, bookmarks and settings are kept.</p><div class="actions"><button class="btn" data-action="closedlg" data-autofocus>Cancel</button><button class="btn danger" data-action="doburn">${ico('flame', 'sm')} Burn</button></div>`);
}
function doBurn() {
  const g = k => $(`[data-chk=${k}]`).getAttribute('aria-checked') === 'true';
  const o = { tabs: g('burnTabs'), hist: g('burnHist'), cook: g('burnCook'), cache: g('burnCache') };
  const n = Object.values(wins).reduce((a, w) => a + w.tabs.length, 0); closeModal();
  const run = () => {
    if (o.tabs) { wins = { normal: mkWin('normal') }; cur = 'normal'; }
    if (o.hist) hist = [];
    toast(`Burned: ${[o.tabs && n + ' tabs', o.hist && 'history', o.cook && 'cookies', o.cache && 'cache'].filter(Boolean).join(', ') || 'nothing selected'}`);
    renderAll();
  };
  if (S.reduce) run(); else { burnFx(); setTimeout(run, 520); }
}

/* ---------- command palette & help ---------- */
function actions() {
  const A = [['New tab', 'Alt+T', () => newTab()], ['Close tab', 'Alt+W', () => closeTab(ft().id)], ['Toggle split view', 'Alt+S', toggleSplit], ['Burn everything…', 'Alt+B', burnDialog],
    ['Switch tab layout (vertical / horizontal)', 'Alt+Shift+V', () => { S.layout = S.layout === 'vertical' ? 'horizontal' : 'vertical'; save(); renderAll(); }],
    ['Collapse or expand sidebar', '', () => { S.collapsed = !S.collapsed; save(); renderAll(); }], ['Theme: Dark', '', () => setTheme('dark')], ['Theme: Light', '', () => setTheme('light')], ['Theme: High contrast', '', () => setTheme('hc')], ['Theme: Auto', '', () => setTheme('auto')],
    ['Show keyboard shortcuts', '?', helpDialog]];
  SECS.forEach(s => A.push(['Settings: ' + s[2], '', () => newTabAt('painz://settings#' + s[0])]));
  WSL.forEach(x => A.push(['Workspace: ' + x.name, '', () => setWs(x.id)]));
  if (S.onion) A.push(['New Tor window', '', newTor]);
  return A;
}
const newTabAt = u => { const t = ft(); if (info(t.url).host === 'settings' || info(t.url).host === 'start') navigate(u); else newTab(u); };
function setTheme(t) { S.theme = t; S.pal = null; S.preset = t === 'hc' ? 'contrast' : S.preset; save(); renderAll(); }
function paletteDialog() {
  let idx = 0; const list = actions();
  openModal(`<div class="palette"><h2 class="sr-only">Command palette</h2><div class="field edge"><input role="combobox" aria-expanded="true" aria-controls="pl" placeholder="Type a command…" aria-label="Command" data-autofocus></div><ul id="pl" role="listbox"></ul></div>`);
  const m = $('#modal'), inp = $('input', m), ul = $('#pl', m), run = f => { closeModal(); f(); };
  const draw = () => { const q = inp.value.toLowerCase(), f = list.filter(a => a[0].toLowerCase().includes(q)); idx = Math.min(idx, Math.max(0, f.length - 1)); ul.innerHTML = f.map((a, i) => `<li role="option" data-i="${list.indexOf(a)}" aria-selected="${i === idx}"><span>${esc(a[0])}</span><span>${esc(a[1])}</span></li>`).join('') || '<li>No matching command</li>'; ul._f = f; };
  inp.addEventListener('input', () => { idx = 0; draw(); });
  inp.addEventListener('keydown', e => { const f = ul._f; if (e.key === 'ArrowDown') { e.preventDefault(); idx = (idx + 1) % f.length; draw(); } else if (e.key === 'ArrowUp') { e.preventDefault(); idx = (idx - 1 + f.length) % f.length; draw(); } else if (e.key === 'Enter' && f[idx]) run(f[idx][2]); });
  ul.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) run(list[+li.dataset.i][2]); });
  draw();
}
function helpDialog() {
  const rows = [['`', 'Show or hide the sidebar'], ['Alt+T', 'New tab (Ctrl+T in Painz)'], ['Alt+W', 'Close tab (Ctrl+W in Painz; a pinned tab needs it twice)'], ['Ctrl+L or Alt+L', 'Focus address bar'], ['Ctrl+K', 'Command palette'], ['Alt+S', 'Split view'], ['Alt+B', 'Burn everything'], ['Alt+Shift+V', 'Switch tab layout'], ['↑ ↓ / ← →', 'Move between tabs (when a tab has focus)'], ['Delete', 'Close the focused tab'], ['Esc', 'Close a menu or dialog'], ['?', 'This list']];
  openModal(`<h2 id="help-title">Keyboard shortcuts</h2><p class="muted">Your real browser may grab Ctrl+T and Ctrl+W, so this prototype also uses Alt.</p>${rows.map(r => `<div class="row" style="justify-content:space-between"><span>${r[1]}</span><kbd>${r[0]}</kbd></div>`).join('')}<div class="actions"><button class="btn primary" data-action="closedlg" data-autofocus>Close</button></div>`);
}

/* ---------- events ---------- */
const A = {
  newtab: () => newTab(), closetab: el => closeTab(+el.dataset.id), back: () => { const t = ft(); if (t.hi > 0) { t.hi--; go(W(), t, t.hist[t.hi], false); renderAll(); } },
  fwd: () => { const t = ft(); if (t.hi < t.hist.length - 1) { t.hi++; go(W(), t, t.hist[t.hi], false); renderAll(); } }, reload: () => { const t = ft(); go(W(), t, t.url, false); renderAll(); toast('Reloaded'); },
  home: () => navigate('painz://start'), layout: () => { S.layout = S.layout === 'vertical' ? 'horizontal' : 'vertical'; save(); closePop(false); renderAll(); toast('Layout: ' + S.layout + ' tabs'); },
  collapse: () => { S.collapsed = !S.collapsed; save(); renderAll(); }, settings: () => { closePop(false); newTabAt('painz://settings'); }, 'settings-ws': () => { closePop(false); newTabAt('painz://settings#workspaces'); }, 'settings-ext': () => { closePop(false); newTabAt('painz://settings#ext'); },
  split: () => { closePop(false); toggleSplit(); }, burn: () => { closePop(false); burnDialog(); }, doburn: doBurn, closedlg: () => closeModal(), help: () => { closePop(false); helpDialog(); }, palette: () => { closePop(false); paletteDialog(); },
  newtor: newTor, win: el => { cur = el.dataset.k; renderAll(); say(cur === 'tor' ? 'Tor window' : 'Normal window'); }, newnormal: el => newNormalFrom(el.dataset.id), setws: el => setWs(el.dataset.id),
  proto: el => el.classList.contains('x') ? closeWindow() : toast('Minimise and maximise do nothing in the prototype'), dismiss: el => el.closest('.cookie').remove(),
  'ws-pop': el => openPop(el, wsPopHTML), 'shield-pop': el => openPop(el, shieldPopHTML), 'conn-pop': el => openPop(el, connPopHTML), 'ext-pop': el => openPop(el, extPopHTML), menu: el => openPop(el, menuPopHTML),
  tier: el => { const h = el.dataset.host; over[h] = Object.assign(over[h] || {}, { tier: el.dataset.v }); const t = ft(); go(W(), t, t.url, false); renderAll(); refreshPop(); toast(`${h}: ${el.textContent} protection`); },
  lower: el => { const h = el.dataset.host; over[h] = Object.assign(over[h] || {}, { tier: 'standard' }); const t = ft(); go(W(), t, t.url, false); renderAll(); toast(`${h} now uses Standard protection`); },
  protect: el => { delete (over[el.dataset.host] || {}).off; const t = ft(); go(W(), t, t.url, false); renderAll(); },
  siteprot2: el => { const h = el.dataset.host, on = el.getAttribute('aria-checked') !== 'true'; over[h] = Object.assign(over[h] || {}, { off: !on }); const t = ft(); go(W(), t, t.url, false); renderAll(); refreshPop(); toast(on ? 'Protections on' : 'Protections off for ' + h); },
  newcircuit: () => { circuitN++; refreshPop(); toast('New circuit built for this site'); }, newidentity: () => { delete wins.tor; cur = 'normal'; closePop(false); renderAll(); toast('New identity: the Tor window was closed and everything in it erased'); },
  pin: el => { const t = tabById(W(), +el.dataset.id); t.pinned = !t.pinned; closePop(false); renderAll(); }, dup: el => { const t = tabById(W(), +el.dataset.id); closePop(false); newTab(t.url); },
  opensplit: el => { const w = W(); w.split = +el.dataset.id; w.pane = 'R'; closePop(false); renderAll(); }, movews: el => { const t = tabById(W(), +el.dataset.id); t.ws = el.dataset.ws; const w = W(); if (w.active === t.id) w.active = (wsTabs(w)[0] || mkTab(w, 'painz://start')).id; closePop(false); renderAll(); toast('Moved to ' + WSL.find(x => x.id === el.dataset.ws).name); },
  closeothers: el => { const w = W(), keep = +el.dataset.id; w.tabs = w.tabs.filter(t => t.id === keep || t.ws !== w.ws || t.pinned); w.active = keep; w.split = null; closePop(false); renderAll(); },
  newws: () => { const cols = ['#f472b6', '#7dff6a', '#fb7185', '#a78bfa']; const n = WSL.length + 1; WSL.push({ id: 'w' + Date.now(), name: 'Workspace ' + n, color: cols[n % cols.length], proxy: 'direct' }); closePop(false); renderAll(); toast('Workspace added'); },
  delws: el => { const id = el.dataset.id; WSL = WSL.filter(x => x.id !== id); wins.normal.tabs = wins.normal.tabs.filter(t => t.ws !== id); if (wins.normal.ws === id) setWs(WSL[0].id); renderAll(); },
  delproxy: el => { proxies = proxies.filter(p => p.name !== el.dataset.name); renderAll(); },
  preset: el => { const p = PRESETS[el.dataset.id]; Object.assign(S, { preset: el.dataset.id, theme: p.theme, accent: p.accent, radius: p.radius, pal: p.pal || null }); save(); renderAll(); },
  accent: el => { S.accent = el.dataset.c; S.preset = ''; if (S.theme === 'hc') S.theme = 'dark'; save(); renderAll(); },
  copytheme: () => { const t = $('#themejson'); try { navigator.clipboard.writeText(t.textContent); } catch (e) { /* fine */ } toast('Theme copied'); }
};
document.addEventListener('click', e => {
  const a = e.target.closest('[data-action]');
  if (a && a.tagName !== 'INPUT') { e.preventDefault(); if (A[a.dataset.action]) { if (!['tier', 'newcircuit'].includes(a.dataset.action) && !a.dataset.pop && !a.closest('#popup')) closePop(false); A[a.dataset.action](a, e); } return; }
  const n = e.target.closest('[data-nav]'); if (n) { e.preventDefault(); closePop(false); const pane = n.closest('[data-pane]'); if (pane) W().pane = pane.dataset.pane; navigate(n.dataset.nav); return; }
  const tab = e.target.closest('.tab'); if (tab) { selectTab(+tab.dataset.id); return; }
  const pane = e.target.closest('[data-pane]'); if (pane && W().split && W().pane !== pane.dataset.pane) { W().pane = pane.dataset.pane; renderAll(); }
});
document.addEventListener('mousedown', e => { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('[data-pop]')) closePop(false); });
document.addEventListener('contextmenu', e => { const tab = e.target.closest('.tab'); if (tab) { e.preventDefault(); openPop(tab, () => tabMenuHTML(+tab.dataset.id), { left: e.clientX, top: e.clientY }); const f = $('button', pop); if (f) f.focus(); } });
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault(); const d = new FormData(f);
  if (f.dataset.form === 'search') { if (d.get('e')) S.engine = d.get('e'); save(); navigate('painz://search?q=' + encodeURIComponent(d.get('q') || '')); }
  if (f.dataset.form === 'proxy') { proxies.push({ name: d.get('name'), type: proxyType, addr: d.get('addr') }); renderAll(); toast('Proxy profile added'); }
});
document.addEventListener('input', e => { const el = e.target; if (el.dataset && el.dataset.wsname) { WSL.find(x => x.id === el.dataset.wsname).name = el.value || 'Workspace'; renderTabs(); } });

document.addEventListener('keydown', e => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName), k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (e.key === 'Escape' && !pop.hidden) { e.preventDefault(); closePop(); return; }
  if (!pop.hidden && pop.contains(e.target) && (k === 'arrowdown' || k === 'arrowup')) { const it = $$('button:not(:disabled)', pop), i = it.indexOf(document.activeElement); if (it.length) { e.preventDefault(); it[(i + (k === 'arrowdown' ? 1 : -1) + it.length) % it.length].focus(); } return; }
  if (e.target.classList && e.target.classList.contains('tab')) {
    const tabs = $$('.tab', e.target.closest('[role=tablist]')), i = tabs.indexOf(e.target), h = e.target.closest('.htabs');
    const nxt = { [h ? 'arrowright' : 'arrowdown']: 1, [h ? 'arrowleft' : 'arrowup']: -1 }[k];
    if (nxt) { e.preventDefault(); tabs[(i + nxt + tabs.length) % tabs.length].focus(); } else if (k === 'home') { e.preventDefault(); tabs[0].focus(); } else if (k === 'end') { e.preventDefault(); tabs[tabs.length - 1].focus(); }
    else if (k === 'delete') { e.preventDefault(); closeTab(+e.target.dataset.id); } else if (k === 'enter' || k === ' ') { e.preventDefault(); selectTab(+e.target.dataset.id); }
    else if (k === 'f10' && e.shiftKey) { e.preventDefault(); const r = e.target.getBoundingClientRect(); openPop(e.target, () => tabMenuHTML(+e.target.dataset.id), { left: r.left + 20, top: r.bottom }); $('button', pop).focus(); }
  }
  if (e.target.classList && e.target.classList.contains('divider') && (k === 'arrowleft' || k === 'arrowright')) { W().pct = Math.max(20, Math.min(80, W().pct + (k === 'arrowleft' ? -3 : 3))); $('[data-pane=L]').style.flexBasis = W().pct + '%'; }
  if (mod && k === 'k') { e.preventDefault(); paletteDialog(); }
  else if ((mod || e.altKey) && k === 'l') { e.preventDefault(); $('#omnibox').focus(); }
  else if (e.altKey && e.shiftKey && k === 'v') { e.preventDefault(); A.layout(); }
  else if (e.key === '`' && !mod && !e.altKey && !typing && !modalOpen()) { e.preventDefault(); if (S.layout === 'vertical') A.collapse(); else toast('The sidebar is for vertical tabs. Alt+Shift+V switches the layout.'); }
  else if (e.altKey && !e.shiftKey && !mod && !typing) { if (k === 't') { e.preventDefault(); newTab(); } else if (k === 'w') { e.preventDefault(); const t = ft(); if (t.pinned && Date.now() - (window.__pinArm || 0) > 2000) { window.__pinArm = Date.now(); toast('Pinned tab. Press it again to close it.'); } else { window.__pinArm = 0; closeTab(t.id); } } else if (k === 's') { e.preventDefault(); toggleSplit(); } else if (k === 'b') { e.preventDefault(); burnDialog(); } }
  else if (mod && e.shiftKey && k === 'delete') { e.preventDefault(); burnDialog(); }
  else if (e.key === '?' && !typing && !modalOpen()) { e.preventDefault(); helpDialog(); }
});
/* split divider drag */
document.addEventListener('mousedown', e => {
  const d = e.target.closest('.divider'); if (!d) return; e.preventDefault(); d.classList.add('drag'); const v = $('#viewport').getBoundingClientRect();
  const mv = ev => { W().pct = Math.max(20, Math.min(80, (ev.clientX - v.left) / v.width * 100)); $('[data-pane=L]').style.flexBasis = W().pct + '%'; };
  const up = () => { d.classList.remove('drag'); removeEventListener('mousemove', mv); removeEventListener('mouseup', up); };
  addEventListener('mousemove', mv); addEventListener('mouseup', up);
});

/* ---------- the end-to-end journey: from setup in, and out by the close button ---------- */
if (new URLSearchParams(location.search).get('from') === 'setup') {
  const p = PRESETS[S.preset];
  if (p) Object.assign(S, { theme: p.theme, accent: p.accent, radius: p.radius, pal: p.pal || null });
  save();
  history.replaceState(null, '', location.pathname);
  setTimeout(() => toast('Welcome to Painz. Your choices from setup are in place.'), 400);
}
function closeWindow() {
  const app = $('#app');
  app.inert = true;
  const card = document.createElement('section');
  card.className = 'closed-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'Painz is closed');
  card.innerHTML = `<div class="cc-in"><div class="lg" data-logo></div><h1 tabindex="-1">Painz is closed</h1>
    <p class="sub">In the real browser, this is where the window goes away. Your settings are kept for next time. Nothing was sent anywhere.</p>
    <div class="cc-b"><button class="btn primary" data-cc="open">Open Painz again</button><button class="btn" data-cc="unin">Uninstall Painz</button><button class="btn" data-cc="setup">Start over from setup</button></div></div>`;
  document.body.appendChild(card);
  card.querySelectorAll('[data-logo]').forEach(e => { e.innerHTML = logoSVG(true); });
  card.addEventListener('click', e => {
    const b = e.target.closest('[data-cc]'); if (!b) return;
    if (b.dataset.cc === 'open') location.reload();
    else if (b.dataset.cc === 'unin') location.href = 'setup.html#uninstall';
    else { try { localStorage.removeItem('painz-proto'); } catch (x) { /* ignore */ } location.href = 'setup.html'; }
  });
  card.querySelector('h1').focus();
}

renderAll();
