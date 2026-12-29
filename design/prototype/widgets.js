'use strict';
/* Painz prototype: custom components. Nothing here uses a native select, checkbox, radio, range,
   colour input, textarea or dialog. Loaded before app.js; everything is resolved at call time. */

/* ---------- logo: a shattered disc (redrawn as vector from the brand image) ---------- */
let _lg = 0, LOGO_PHOTO = false;
/* If the real logo photo is dropped at assets/logo.jpg, use it (cropped to the disc). Otherwise draw the vector. */
(function probeLogo() { const im = new Image(); im.onload = () => { LOGO_PHOTO = true; if (typeof renderAll === 'function') renderAll(); }; im.src = 'assets/logo.jpg'; })();
function _rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
/* a crack is a filled sliver: thickest mid-way, tapering to a point, like real glass */
function _crack(pts, r, W, branch) {
  const p = [pts[0]];
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; for (let k = 1; k <= 3; k++) { const t = k / 3, j = k < 3 ? (r() - .5) * 1.6 : 0; p.push([x0 + (x1 - x0) * t + j, y0 + (y1 - y0) * t + (k < 3 ? (r() - .5) * 1.6 : 0)]); } }
  const L = p.length, left = [], right = [];
  for (let i = 0; i < L; i++) {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(L - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], m = Math.hypot(tx, ty) || 1, nx = -ty / m, ny = tx / m, t = i / (L - 1);
    const prof = branch ? Math.pow(1 - t, .75) : Math.pow(Math.sin(Math.PI * Math.min(.97, Math.max(.03, t))), .6);
    const hw = Math.max(.18, W * prof) / 2; left.push([p[i][0] + nx * hw, p[i][1] + ny * hw]); right.push([p[i][0] - nx * hw, p[i][1] - ny * hw]);
  }
  const f = q => q[0].toFixed(1) + ' ' + q[1].toFixed(1);
  return 'M' + left.map(f).join('L') + 'L' + right.reverse().map(f).join('L') + 'Z';
}
function logoSVG(detail) {
  const n = ++_lg;
  if (LOGO_PHOTO) return `<svg class="logo-svg" viewBox="0 0 200 200" aria-hidden="true" focusable="false"><defs><clipPath id="lp${n}"><circle cx="100" cy="100" r="96"/></clipPath></defs><image href="assets/logo.jpg" x="-13" y="-13" width="226" height="226" clip-path="url(#lp${n})" preserveAspectRatio="xMidYMid slice"/></svg>`;
  const r = _rng(7);
  const cracks = [
    [[[62, 24], [57, 40], [48, 58], [43, 70], [40, 82], [32, 96], [24, 110]], 4.6],
    [[[43, 70], [30, 69], [19, 73]], 3, 1], [[[48, 58], [56, 52], [60, 54]], 2, 1],
    [[[78, 87], [66, 78], [54, 73], [43, 70]], 3.6],
    [[[125, 88], [142, 84], [160, 78], [177, 66]], 4.2], [[[160, 78], [168, 90], [182, 96]], 2.6, 1],
    [[[90, 114], [91, 136], [96, 152], [103, 174], [102, 192]], 4.4], [[[96, 152], [88, 160], [84, 172]], 2.4, 1],
    [[[95, 141], [114, 143], [141, 141], [163, 136], [178, 131]], 3.8],
    [[[106, 105], [112, 109], [128, 119], [147, 128], [178, 135]], 3.6]
  ];
  const cd = cracks.map(([pts, w, br]) => ({ d: _crack(pts, r, w, br), w }));
  let scratch = '';
  if (detail) for (let i = 0; i < 70; i++) { const x = r() * 190 + 5, y = r() * 190 + 5, a = r() * Math.PI, l = 4 + r() * 22, o = (.12 + r() * .4).toFixed(2); scratch += `M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)}`; if (i % 9 === 8) { scratch += `" stroke-opacity="${o}"/><path fill="none" stroke="#e3d8ff" stroke-width="${(.3 + r() * .4).toFixed(2)}" d="`; } }
  return `<svg class="logo-svg" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="a${n}" cx=".42" cy=".36" r=".8"><stop offset="0" stop-color="#8f63ff"/><stop offset=".5" stop-color="#4b1fe0"/><stop offset="1" stop-color="#1b0766"/></radialGradient>
    <radialGradient id="v${n}" cx=".5" cy=".5" r=".5"><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#05010f" stop-opacity=".62"/></radialGradient>
    <radialGradient id="h${n}" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#d6c6ff"/><stop offset=".6" stop-color="#8c66ff"/><stop offset="1" stop-color="#4a24c8"/></radialGradient>
    <clipPath id="c${n}"><circle cx="100" cy="100" r="93"/></clipPath>
    <filter id="f${n}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="11" result="t"/><feColorMatrix in="t" values="0 0 0 0 .86  0 0 0 0 .78  0 0 0 0 1  0 0 0 11 -6.6"/></filter>
  </defs>
  <g clip-path="url(#c${n})">
    <rect width="200" height="200" fill="url(#a${n})"/>
    <path d="M62 24C57 40 48 58 43 70L19 73 4 60 4 30 30 8z" fill="#fff" opacity=".2"/>
    <path d="M125 88C142 84 160 78 177 66L196 52 196 110 178 131 147 128 128 119 106 105z" fill="#e1d6ff" opacity=".22"/>
    <path d="M43 70L78 87 90 114C91 136 96 152 103 174L102 196 30 196 12 150 24 110 40 82z" fill="#06011a" opacity=".42"/>
    <path d="M90 114L106 105 128 119 147 128 178 135 163 136 141 141 114 143 95 141z" fill="#fff" opacity=".08"/>
    <path d="M96 152L103 174 102 196 150 196 178 160 178 131 163 136 141 141 114 143 95 141z" fill="#0c0330" opacity=".4"/>
    <rect width="200" height="200" filter="url(#f${n})" opacity="${detail ? .55 : .25}"/>
    ${detail ? `<g fill="none" stroke="#e3d8ff" stroke-linecap="round" stroke-width=".5"><path fill="none" stroke="#e3d8ff" stroke-width=".5" d="${scratch}" stroke-opacity=".3"/></g>` : ''}
    <circle cx="100" cy="100" r="31" fill="#14064a"/>
    <circle cx="100" cy="100" r="27" fill="url(#h${n})"/>
    <circle cx="100" cy="100" r="27" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width=".7"/>
    <circle cx="101" cy="100" r="13.5" fill="#04010c" stroke="#6a45ff" stroke-width="1" stroke-opacity=".7"/>
    <g stroke-linejoin="round">
      ${cd.map(c => `<path d="${c.d}" fill="none" stroke="#d6c8ff" stroke-opacity=".5" stroke-width=".7" transform="translate(.8 -.8)"/>`).join('')}
      ${cd.map(c => `<path d="${c.d}" fill="#02000a"/>`).join('')}
    </g>
    <path d="M121 42L128 37 113 74 111 70z" fill="#fff" opacity=".75"/><path d="M129 35L131 34 118 62z" fill="#fff" opacity=".5"/>
    <rect width="200" height="200" fill="url(#v${n})"/>
  </g>
  <circle cx="100" cy="100" r="93" fill="none" stroke="#b9a2ff" stroke-opacity=".55" stroke-width="1.2"/>
  <circle cx="100" cy="100" r="95.5" fill="none" stroke="#7a52ff" stroke-opacity=".25" stroke-width="1.2"/>
</svg>`;
}

/* ---------- controls: markup builders ---------- */
const DDS = {};
function ddBtn(id, opts, cur, onPick, label) {
  DDS[id] = { opts: opts.map(o => Array.isArray(o) ? o : [o, o]), onPick };
  const c = DDS[id].opts.find(o => String(o[0]) === String(cur)) || DDS[id].opts[0];
  return `<button type="button" class="dd edge" data-dd="${esc(id)}" aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(label)}: ${esc(c[1])}"><span>${esc(c[1])}</span>${ico('chev', 'sm')}</button>`;
}
const swBtn = (k, label, on, dis) => `<button type="button" class="sw" role="switch" aria-checked="${!!on}" data-sw="${k}" aria-label="${esc(label)}" ${dis ? 'disabled' : ''}></button>`;
const chkBtn = (k, on, label) => `<button type="button" class="chk edge" role="checkbox" aria-checked="${!!on}" data-chk="${k}" aria-label="${esc(label || k)}">${ico('check', 'sm')}</button>`;
function slBtn(k, val, min, max, step, label, grad) {
  const p = (val - min) / (max - min) * 100;
  return `<div class="sl" role="slider" tabindex="0" data-sl="${k}" data-min="${min}" data-max="${max}" data-step="${step}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${val}" aria-label="${esc(label)}">${grad ? '<span class="grad" style="background:' + grad + '"></span>' : ''}<span class="tr"></span><span class="ticks"></span><span class="fl" style="width:${p}%"></span><span class="th" style="left:${p}%"></span></div>`;
}
function slPaint(el, val) {
  const min = +el.dataset.min, max = +el.dataset.max, p = (val - min) / (max - min) * 100;
  el.setAttribute('aria-valuenow', val); el.querySelector('.fl').style.width = p + '%'; el.querySelector('.th').style.left = p + '%';
}

/* ---------- colour maths for the picker ---------- */
function hexHsl(hex) {
  let [r, g, b] = hex2rgb(hex).map(v => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}
function hslHex(h, s, l) {
  s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgb2hex([f(0) * 255, f(8) * 255, f(4) * 255]);
}
function colorPopHTML() {
  const [h, s, l] = hexHsl(S.accent);
  return `<h3>Accent colour</h3><div class="cprev edge" style="--cv:${S.accent}" id="cprev"></div>
  <div class="crow"><span class="micro">H</span>${slBtn('c.h', h, 0, 360, 1, 'Hue', 'linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)')}</div>
  <div class="crow"><span class="micro">S</span>${slBtn('c.s', s, 0, 100, 1, 'Saturation', `linear-gradient(90deg,${hslHex(h, 0, l)},${hslHex(h, 100, l)})`)}</div>
  <div class="crow"><span class="micro">L</span>${slBtn('c.l', l, 0, 100, 1, 'Lightness', `linear-gradient(90deg,#000,${hslHex(h, s, 50)},#fff)`)}</div>
  <div class="field edge" style="margin-top:8px"><input data-hex value="${S.accent}" aria-label="Hex colour" maxlength="7" spellcheck="false"></div>
  <p class="muted" style="font-size:.85em;margin:8px 0 0">Text on top of your colour is auto-adjusted to stay readable.</p>`;
}
function paintColorPop() {
  const [h, s, l] = hexHsl(S.accent), cp = $('#cprev'); if (!cp) return;
  cp.style.setProperty('--cv', S.accent);
  const set = (k, v, g) => { const el = $(`[data-sl="${k}"]`, pop); if (el) { slPaint(el, v); if (g) el.querySelector('.grad').style.background = g; } };
  set('c.h', h); set('c.s', s, `linear-gradient(90deg,${hslHex(h, 0, l)},${hslHex(h, 100, l)})`); set('c.l', l, `linear-gradient(90deg,#000,${hslHex(h, s, 50)},#fff)`);
  const hx = $('[data-hex]', pop); if (hx && document.activeElement !== hx) hx.value = S.accent;
}

/* ---------- value plumbing ---------- */
function afterTheme() {
  $$('[id^="o-"]').forEach(o => { const k = o.id.slice(2); o.textContent = S[k] + (k === 'zoom' ? '%' : ' px'); });
  const r = $('#ratios'); if (r) r.innerHTML = ratiosHTML();
  const tj = $('#themejson'); if (tj) tj.textContent = themeJSON();
  $$('[data-action=accent]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === S.accent.toLowerCase())));
  const cb = $('[data-cpick]'); if (cb) { cb.style.setProperty('--cv', S.accent); cb.lastChild.textContent = S.accent; }
  if (!pop.hidden) paintColorPop();
}
function setVal(k, v, final) {
  if (k.startsWith('c.')) {
    const hsl = hexHsl(S.accent); hsl['hsl'.indexOf(k[2])] = v; S.accent = hslHex(...hsl); S.preset = ''; if (S.theme === 'hc') S.theme = 'dark'; save(); apply(); afterTheme(); return;
  }
  S[k] = v; if (['theme', 'accent', 'radius', 'fs'].includes(k)) S.preset = ''; if (k === 'theme') S.pal = null;
  save(); apply(); afterTheme();
  if (final) {
    if (k === 'onion') { if (!v && wins.tor) { delete wins.tor; cur = 'normal'; } toast(v ? 'Onion & Tor features on' : 'Onion & Tor features off'); }
    renderAll();
    const sel = [`[data-sw="${k}"]`, `[data-sl="${k}"]`, `[data-dd="${k}"]`, `[data-rad="${k}"][data-v="${v}"]`].join(',');
    const n = $(sel); if (n) n.focus();
  }
}

/* ---------- interaction ---------- */
let ddOpen = null;
function openDD(btn) {
  const reg = DDS[btn.dataset.dd]; if (!reg) return; ddOpen = btn.dataset.dd; btn.setAttribute('aria-expanded', 'true');
  const cur = btn.firstElementChild.textContent;
  openPop(btn, () => `<div class="lb" role="presentation">${reg.opts.map(o => `<button type="button" role="option" data-ddv="${esc(o[0])}" aria-selected="${o[1] === cur}"><span>${esc(o[1])}</span>${o[1] === cur ? ico('check', 'sm') : ''}</button>`).join('')}</div>`);
  pop.className = 'lbp'; pop.setAttribute('role', 'listbox'); pop.style.minWidth = btn.offsetWidth + 'px';
  const s = $('[aria-selected=true]', pop); if (s) s.focus();
}
document.addEventListener('click', e => {
  const t = e.target;
  let n;
  if ((n = t.closest('[data-ddv]'))) { const reg = DDS[ddOpen]; closePop(); if (reg) reg.onPick(n.dataset.ddv); return; }
  if ((n = t.closest('[data-sw]')) && !n.disabled) { setVal(n.dataset.sw, n.getAttribute('aria-checked') !== 'true', true); return; }
  if ((n = t.closest('[data-rad]'))) { setVal(n.dataset.rad, n.dataset.v, true); return; }
  if ((n = t.closest('[data-dd]'))) { openDD(n); return; }
  if ((n = t.closest('[data-cpick]'))) { openPop(n, colorPopHTML); pop.className = 'cp'; return; }
  if ((n = t.closest('[data-chk]'))) { n.setAttribute('aria-checked', n.getAttribute('aria-checked') !== 'true'); return; }
});
document.addEventListener('input', e => {
  const h = e.target.closest('[data-hex]'); if (h && /^#[0-9a-f]{6}$/i.test(h.value)) { S.accent = h.value.toLowerCase(); S.preset = ''; save(); apply(); afterTheme(); }
});
/* sliders: pointer + keyboard */
function slFromEvent(el, e) {
  const r = el.getBoundingClientRect(), min = +el.dataset.min, max = +el.dataset.max, st = +el.dataset.step;
  const v = min + Math.round(((e.clientX - r.left) / r.width * (max - min)) / st) * st; return Math.max(min, Math.min(max, v));
}
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('.sl'); if (!el) return; e.preventDefault(); el.focus(); el.setPointerCapture(e.pointerId); el._drag = true;
  const v = slFromEvent(el, e); slPaint(el, v); setVal(el.dataset.sl, v, false);
});
document.addEventListener('pointermove', e => { const el = e.target.closest && e.target.closest('.sl'); if (!el || !el._drag) return; const v = slFromEvent(el, e); slPaint(el, v); setVal(el.dataset.sl, v, false); });
document.addEventListener('pointerup', e => { const el = e.target.closest && e.target.closest('.sl'); if (!el || !el._drag) return; el._drag = false; const k = el.dataset.sl; if (!k.startsWith('c.')) setVal(k, +el.getAttribute('aria-valuenow'), true); });
document.addEventListener('keydown', e => {
  const el = e.target;
  if (el.classList && el.classList.contains('sl')) {
    const min = +el.dataset.min, max = +el.dataset.max, st = +el.dataset.step; let v = +el.getAttribute('aria-valuenow'); const k = e.key;
    const d = { ArrowRight: st, ArrowUp: st, ArrowLeft: -st, ArrowDown: -st, PageUp: st * 10, PageDown: -st * 10 }[k];
    if (d !== undefined) v += d; else if (k === 'Home') v = min; else if (k === 'End') v = max; else return;
    e.preventDefault(); v = Math.max(min, Math.min(max, v)); slPaint(el, v); setVal(el.dataset.sl, v, !el.dataset.sl.startsWith('c.'));
    if (!el.dataset.sl.startsWith('c.')) { const n = $(`[data-sl="${el.dataset.sl}"]`); if (n) n.focus(); }
  }
  if (el.getAttribute && el.getAttribute('role') === 'radio' && el.dataset.rad && ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(e.key)) {
    const g = $$('[role=radio][data-rad="' + el.dataset.rad + '"]'), i = g.indexOf(el), nx = g[(i + (/Down|Right/.test(e.key) ? 1 : -1) + g.length) % g.length];
    e.preventDefault(); nx.click();
  }
});

/* ---------- modal (our own, instead of the browser's native dialog) ---------- */
let modalRet = null;
function openModal(html) {
  const v = $('#veil'), m = $('#modal'); modalRet = document.activeElement; m.innerHTML = html; v.hidden = false; $('#app').inert = true;
  const f = $('[data-autofocus]', m) || $('button,input', m); if (f) f.focus();
}
function closeModal() { const v = $('#veil'); if (v.hidden) return; v.hidden = true; $('#app').inert = false; $('#modal').innerHTML = ''; if (modalRet && document.contains(modalRet)) modalRet.focus(); }
const modalOpen = () => !$('#veil').hidden;
document.addEventListener('keydown', e => {
  if (!modalOpen()) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeModal(); }
  else if (e.key === 'Tab') { const f = $$('button:not(:disabled),input,[tabindex="0"]', $('#modal')); if (!f.length) return; const a = document.activeElement, i = f.indexOf(a); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
}, true);
document.addEventListener('mousedown', e => { if (e.target.id === 'veil') closeModal(); });

/* ---------- tooltips (replace the native title bubble) ---------- */
let tipT;
function showTip(el) {
  const txt = el.dataset.tip || el.getAttribute('aria-label'); if (!txt) return; const t = $('#tip'); t.textContent = txt; t.hidden = false;
  const r = el.getBoundingClientRect(), w = t.offsetWidth; t.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; t.style.top = (r.bottom + 8) + 'px';
}
document.addEventListener('mouseover', e => { const el = e.target.closest('[data-tip],.tb[aria-label]'); clearTimeout(tipT); if (el) tipT = setTimeout(() => showTip(el), 450); else $('#tip').hidden = true; });
document.addEventListener('focusin', e => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) showTip(el); else $('#tip').hidden = true; });
document.addEventListener('mousedown', () => { $('#tip').hidden = true; clearTimeout(tipT); });

/* ---------- signature motion ---------- */
function fxCrack() { const c = $('#crack'); if (!c) return; c.classList.remove('run'); void c.getBoundingClientRect(); c.classList.add('run'); }
function burnFx() {
  const W8 = ['0 0,50% 0', '50% 0,100% 0', '100% 0,100% 50%', '100% 50%,100% 100%', '100% 100%,50% 100%', '50% 100%,0 100%', '0 100%,0 50%', '0 50%,0 0'];
  const D = [[-.6, -1], [.6, -1], [1, -.5], [1, .5], [.6, 1], [-.6, 1], [-1, .5], [-1, -.5]], R = [-22, 18, 26, -14, 20, -24, 16, -18];
  const f = document.createElement('div'); f.className = 'burnfx'; f.setAttribute('aria-hidden', 'true');
  f.innerHTML = `<div class="shardwrap">${W8.map((w, i) => `<div style="clip-path:polygon(50% 50%,${w});--dx:${D[i][0] * 300}px;--dy:${D[i][1] * 300}px;--r:${R[i]}deg;animation-delay:${.16 + i * .025}s">${logoSVG(true)}</div>`).join('')}</div><div class="cap">Burning</div>`;
  document.body.appendChild(f); setTimeout(() => f.remove(), 1150);
}

/* Each search engine's own logo (assets/engines/, sources and hashes in SOURCES.md), shown wherever an engine is chosen. */
const ENGLOGO = { 'DuckDuckGo': 'duckduckgo.svg', 'Startpage': 'startpage.svg', 'Brave Search': 'brave.ico', 'Google': 'google.ico', 'Bing': 'bing.ico',
  'Ecosia': 'ecosia.svg', 'Qwant': 'qwant.svg', 'Wikipedia': 'wikipedia.ico', 'Wikipedia (en)': 'wikipedia.ico', 'Perplexity': 'perplexity.svg' };
function engLogo(name, size = 20) {
  const f = ENGLOGO[name];
  return f ? `<img class="englogo" src="assets/engines/${f}" alt="" width="${size}" height="${size}">` : '';
}
