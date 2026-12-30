"use strict";
/* Shared globals for the standalone design pages (brand, setup, website, social). Generated from app.js icons. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = {
  back: 'M20 12H5M11 6L5 12l6 6', fwd: 'M4 12h15M13 6l6 6-6 6', reload: 'M18 9l-2-3H9L6 9v6l3 3h6l3-3M18 5v4h-4',
  shield: 'M12 3l8 3v7l-8 8-8-8V6z', lock: 'M6 11h12v9H6zM9 11V8l1.5-2h3L15 8v3', plus: 'M12 4v16M4 12h16', x: 'M5 5l14 14M19 5L5 19', split: 'M4 5h16v14H4zM12 5v14',
  flame: 'M12 2l4 6-2 3 4 5-3 6H9l-3-6 4-5-1-3z', menu: 'M4 7h16M4 12h11M4 17h16', search: 'M10 4l4 2 2 4-2 4-4 2-4-2-2-4 2-4zM15 15l6 6', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M13 4v6M7 14v6',
  globe: 'M12 3l7 4v10l-7 4-7-4V7zM5 7l7 4 7-4M12 11v10', onion: 'M12 3l6 9-6 9-6-9zM12 8l-2 4 2 5 2-5z', box: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5', side: 'M4 5h16v14H4zM9 5v14',
  home: 'M4 12l8-8 8 8M6 10v10h12V10', chev: 'M6 9l6 6 6-6', check: 'M5 12l5 5 9-10', pin: 'M8 4h8l-1 6 3 3H6l3-3zM12 13v8', kbd: 'M3 7h18v10H3zM8 11h.01M12 11h.01M16 11h.01M8 14h8',
  eye: 'M2 12l5-6h10l5 6-5 6H7zM12 9l3 3-3 3-3-3z', lay: 'M3 5h18v14H3zM3 10h18', user: 'M12 4l4 4-4 4-4-4zM4 21l4-6h8l4 6', info: 'M12 3l9 9-9 9-9-9zM12 11v5M12 8v.01', dl: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  net: 'M4 15l8-8 8 8M8 17l4-4 4 4M12 20v.01', text: 'M5 6h14M12 6v13M9 19h6', pal: 'M12 3l9 6-3 12H6L3 9z', sync: 'M5 9l4-4 4 4M9 5v10M19 15l-4 4-4-4M15 19V9'
};
Object.assign(P, {
  star: 'M12 3l2.6 6 6.4.6-4.8 4.3 1.5 6.3L12 17l-5.7 3.2 1.5-6.3L3 9.6l6.4-.6z', clock: 'M9 3h6l5 5v8l-5 5H9l-5-5V8zM12 8v4l3 2', key: 'M7 14a4 4 0 1 1 3.5-6H21v3h-3v3h-3v-3h-4.5A4 4 0 0 1 7 14z',
  folder: 'M3 6h7l2 2h9v11H3z', copy: 'M8 8h12v12H8zM4 4h12v3M4 4v12h3', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6M14 11v6', file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  warn: 'M12 3l10 18H2zM12 10v5M12 18v.01', wifioff: 'M3 3l18 18M5 12a10 10 0 0 1 4-2.4M8 15a6 6 0 0 1 3-1.6M12 19h.01M15 11a10 10 0 0 1 4 1', bell: 'M6 17V11l2-5h8l2 5v6zM4 17h16M10 20h4',
  cam: 'M3 7h12v10H3zM15 11l6-3v8l-6-3', pin2: 'M12 21l-6-9V6l6-3 6 3v6z', tabs: 'M3 6h8v4H3zM13 6h8v4h-8zM3 12h18v7H3z', up: 'M6 15l6-6 6 6', open: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', shield2: 'M12 3l8 3v7l-8 8-8-8V6zM9 12l2 2 4-4'
});
const ico = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const hex2rgb = h => { h = h.replace('#', ''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb2hex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const S = { reduce: false }, pop = { hidden: true };
function say() {} function toast() {}
/* Moves a window that has no title bar of the system's by the bar Painz draws. The buttons on the bar keep working. In an
   ordinary browser tab the browser ignores moveTo, so the prototype pages are not affected. */
function dragWindow(sel) {
  document.addEventListener('pointerdown', e => {
    const bar = e.target.closest(sel); if (!bar || e.button !== 0 || e.target.closest('button')) return;
    const dx = e.screenX - window.screenX, dy = e.screenY - window.screenY;
    bar.setPointerCapture(e.pointerId);
    const move = ev => window.moveTo(ev.screenX - dx, ev.screenY - dy);
    const stop = () => { bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', stop); bar.removeEventListener('pointercancel', stop); };
    bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', stop); bar.addEventListener('pointercancel', stop);
  });
}
