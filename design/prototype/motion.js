'use strict';
/* Painz prototype: motion layer. Every effect here is cosmetic and is skipped when "Reduce motion"
   is on or the system asks for reduced motion. The signature idea is the logo's: things crack, cut and shatter. */

const calm = () => S.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches;
const WEDGES = ['0 0,50% 0', '50% 0,100% 0', '100% 0,100% 50%', '100% 50%,100% 100%', '100% 100%,50% 100%', '50% 100%,0 100%', '0 100%,0 50%', '0 50%,0 0'];
const DIRS = [[-.6, -1], [.6, -1], [1, -.5], [1, .5], [.6, 1], [-.6, 1], [-1, .5], [-1, -.5]], ROTS = [-22, 18, 26, -14, 20, -24, 16, -18];

/* 1. Start-up: the disc assembles from eight shards (the reverse of Burn). Once per session. */
function assembleFx() {
  if (calm() || new URLSearchParams(location.search).has('demo')) return; try { if (sessionStorage.getItem('painz-splash')) return; sessionStorage.setItem('painz-splash', '1'); } catch (e) { /* storage blocked: still show */ }
  const f = document.createElement('div'); f.className = 'splash'; f.setAttribute('aria-hidden', 'true');
  f.innerHTML = `<div class="shardwrap">${WEDGES.map((w, i) => `<div style="clip-path:polygon(50% 50%,${w});--dx:${DIRS[i][0] * 320}px;--dy:${DIRS[i][1] * 320}px;--r:${ROTS[i]}deg;animation-delay:${i * .045}s">${logoSVG(true)}</div>`).join('')}</div><div class="cap">Painz</div>`;
  document.body.appendChild(f); setTimeout(() => f.classList.add('out'), 1250); setTimeout(() => f.replaceWith(), 1750);
}

/* 2. Numbers count up when a panel opens (blocked trackers, etc.) */
function countUp(el) {
  const to = parseInt(el.textContent.replace(/\D/g, ''), 10); if (!to || calm()) return; const t0 = performance.now(), dur = 520;
  const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e).toLocaleString(); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
const _openPop = openPop;
openPop = function (anchor, fn, at) { _openPop(anchor, fn, at); $$('.big', pop).forEach(countUp); };

/* 3. Entering the Tor window: a cold cyan light sweeps across */
let lastCur = 'normal';
const _renderAll = renderAll;
renderAll = function () {
  const c = cur; _renderAll();
  if (c !== lastCur) { lastCur = c; if (!calm()) { const a = $('#app'); a.classList.remove('sweep'); void a.offsetWidth; a.classList.add('sweep'); setTimeout(() => a.classList.remove('sweep'), 800); } }
};

/* 4. Theme changes cross-fade instead of snapping */
function fadeTheme() { if (calm()) return; const h = document.documentElement; h.classList.add('themefade'); clearTimeout(fadeTheme.t); fadeTheme.t = setTimeout(() => h.classList.remove('themefade'), 420); }
const _preset = A.preset; A.preset = function (el) { fadeTheme(); _preset(el); };
const _setTheme = setTheme; setTheme = function (t) { fadeTheme(); _setTheme(t); };
const _setVal = setVal; setVal = function (k, v, f) { if (k === 'theme') fadeTheme(); _setVal(k, v, f); };

/* 5. A tab that finishes loading flashes its edge once */
const _navigate = navigate;
navigate = function (url, tab) { _navigate(url, tab); if (calm()) return; const s = $('.tab[aria-selected=true]'); if (s) { s.classList.remove('pulse'); void s.offsetWidth; s.classList.add('pulse'); } };

assembleFx();

/* Demo links for screenshots and reviews: index.html?demo=1&go=<url>&tor=1&preset=<id>&burn=1
   Nothing here is saved to the user's own profile beyond the usual prototype settings. */
(function demo() {
  const q = new URLSearchParams(location.search); if (!q.has('demo')) return;
  if (q.get('preset') && PRESETS[q.get('preset')]) A.preset({ dataset: { id: q.get('preset') } });
  if (q.get('tor')) { S.onion = true; newTor(); }
  if (q.get('go')) navigate(q.get('go'));
  if (q.get('burn')) burnDialog();
  if (q.get('shield')) { const b = $('[data-pop=shield]'); if (b) openPop(b, shieldPopHTML); }
})();
