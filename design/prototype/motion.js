'use strict';
/* Painz prototype: motion that helps. Skipped when "Reduce motion" is on or the system asks for less motion. */

const calm = () => S.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Numbers count up when a panel opens (blocked trackers, etc.) */
function countUp(el) {
  const to = parseInt(el.textContent.replace(/\D/g, ''), 10); if (!to || calm()) return; const t0 = performance.now(), dur = 520;
  const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e).toLocaleString(); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
const _openPop = openPop;
openPop = function (anchor, fn, at) { _openPop(anchor, fn, at); $$('.big', pop).forEach(countUp); };

/* Theme changes cross-fade instead of snapping */
function fadeTheme() { if (calm()) return; const h = document.documentElement; h.classList.add('themefade'); clearTimeout(fadeTheme.t); fadeTheme.t = setTimeout(() => h.classList.remove('themefade'), 420); }
const _preset = A.preset; A.preset = function (el) { fadeTheme(); _preset(el); };
const _setTheme = setTheme; setTheme = function (t) { fadeTheme(); _setTheme(t); };
const _setVal = setVal; setVal = function (k, v, f) { if (k === 'theme') fadeTheme(); _setVal(k, v, f); };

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

/* The website embeds this prototype and can ask it to change palette. It answers with the colours now in use, so the page
   around it can wear the same ones. Same origin only. */
window.addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data || e.data.painz !== 'preset' || !PRESETS[e.data.id]) return;
  A.preset({ dataset: { id: e.data.id } });
  requestAnimationFrame(() => {
    const cs = getComputedStyle(document.documentElement), vars = {};
    for (const k of ['--bg', '--surface', '--surface2', '--surface3', '--text', '--dim', '--line', '--bstrong', '--accent', '--accent-ink', '--accent-text']) vars[k] = cs.getPropertyValue(k).trim();
    parent.postMessage({ painz: 'vars', vars, scheme: document.documentElement.getAttribute('data-theme') }, location.origin);
  });
});
