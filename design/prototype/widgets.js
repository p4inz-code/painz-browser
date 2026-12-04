'use strict';
/* Painz prototype: custom components. Nothing here uses a native select, checkbox, radio, range,
   colour input, textarea or dialog. Loaded before app.js; everything is resolved at call time. */

/* ---------- logo: a shattered disc (redrawn as vector from the brand image) ---------- */
let _lg = 0;
function logoSVG(detail) {
  const n = ++_lg;
  const scratch = detail ? '<g stroke="#d9c8ff" stroke-width=".6" opacity=".38" fill="none"><path d="M30 40L62 52M44 150L88 138M130 40L160 56M120 170L150 160M70 30L96 44M150 100L182 104M36 100L58 108M110 60L138 74M60 120L82 126M168 120L186 132"/></g><g stroke="#fff" stroke-width=".5" opacity=".28" fill="none"><path d="M54 62L80 66M138 150L170 146M100 36L126 40M24 130L50 136"/></g>' : '';
  return `<svg class="logo-svg" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
  <defs><radialGradient id="lg${n}" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="#a77dff"/><stop offset=".55" stop-color="#5b2bdc"/><stop offset="1" stop-color="#220a6e"/></radialGradient><clipPath id="lc${n}"><circle cx="100" cy="100" r="92"/></clipPath></defs>
  <g clip-path="url(#lc${n})">
    <rect width="200" height="200" fill="url(#lg${n})"/>
    <path d="M60 18L58 48 40 70 72 74 86 90 84 100 30 100 28 112 8 100 8 40z" fill="#fff" opacity=".07"/>
    <path d="M116 94L142 86 172 70 192 60 200 60 200 150 150 128 118 112z" fill="#fff" opacity=".1"/>
    <path d="M96 128L100 152 88 170 96 200 30 200 20 150 28 112z" fill="#000" opacity=".16"/>
    <path d="M100 152L128 146 160 152 150 128 118 112 96 128z" fill="#fff" opacity=".06"/>
    ${scratch}
    <circle cx="100" cy="100" r="34" fill="#2b0f8f" opacity=".85"/>
    <circle cx="100" cy="100" r="28" fill="#8d63ff"/>
    <circle cx="100" cy="100" r="24" fill="#b99cff" opacity=".55"/>
    <circle cx="102" cy="100" r="11.5" fill="#070310"/>
    <g fill="none" stroke="#05020d" stroke-linejoin="round" stroke-linecap="round">
      <path d="M60 18L58 48 40 70 48 92 28 112" stroke-width="4.6"/>
      <path d="M40 70L72 74 86 90 84 100 100 110 118 96" stroke-width="3.6"/>
      <path d="M118 96L142 86 172 70 192 60" stroke-width="4.2"/>
      <path d="M96 128L100 152 88 170 96 196" stroke-width="4.2"/>
      <path d="M118 112L150 128 176 138 196 150" stroke-width="3.8"/>
      <path d="M100 152L128 146 160 152" stroke-width="2.8"/>
    </g>
    <g fill="none" stroke="#c9b3ff" stroke-width=".7" opacity=".5"><path d="M61 19L59 49 41 71M119 97L143 87M97 129L101 153"/></g>
  </g>
  <circle cx="100" cy="100" r="92" fill="none" stroke="#b9a0ff" stroke-opacity=".45" stroke-width="1.4"/>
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

/* ---------- modal (replaces <dialog>) ---------- */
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
