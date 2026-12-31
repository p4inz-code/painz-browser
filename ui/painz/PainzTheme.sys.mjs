/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The live theme engine (milestone 2.8, and the "peak customization" the owner asked for).
//
// One JSON setting, painz.theme.json, holds a preset (one of the eight palettes of the design) plus any overrides: every
// palette colour, the accent, the corner cut, text size, density, the font, and how tabs look. The module turns that
// into a style sheet and applies it to every browser window as it changes. The same values colour Painz's own pages.
// The pure functions have no browser dependency and are tested outside it (scripts/test-painz.mjs).

import { PRESETS } from "./PainzPresets.sys.mjs";

export { PRESETS };
export const PREF = "painz.theme.json";
export const PAL_KEYS = ["bg", "surface", "surface2", "surface3", "text", "dim", "line", "bstrong"];

export const DEFAULTS = {
  preset: "painz",
  accent: null, // hex, or null for the preset's accent
  cut: null, // corner cut in px, 0 to 16, or null for the preset's
  fs: 13, // interface text size in px, 12 to 18
  density: "normal", // compact | normal | roomy
  font: "plex", // plex | system | dyslexia
  pal: {}, // overrides for any of PAL_KEYS
  tabs: { cut: true, mark: "top", closeAlways: false, width: "normal" }, // mark: top | left | bottom | none; width: narrow | normal | wide
  reduceMotion: false,
  effect: "gradient", // flat | gradient | shine | metal, for the toolbar and sidebar surfaces (decision 58)
};

export const EFFECTS = ["flat", "gradient", "shine", "metal"];

const HEX = /^#[0-9a-f]{6}$/i;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(+n) ? +n : lo));
const oneOf = (v, list, d) => (list.includes(v) ? v : d);

// Accepts anything, returns a complete, safe state. Unknown keys are dropped.
export function sanitize(input) {
  const s = input && typeof input === "object" ? input : {};
  const pal = {};
  for (const k of PAL_KEYS) {
    if (s.pal && HEX.test(s.pal[k] || "")) {
      pal[k] = s.pal[k].toLowerCase();
    }
  }
  const t = s.tabs && typeof s.tabs === "object" ? s.tabs : {};
  return {
    preset: s.preset in PRESETS ? s.preset : DEFAULTS.preset,
    accent: HEX.test(s.accent || "") ? s.accent.toLowerCase() : null,
    cut: s.cut === null || s.cut === undefined ? null : clamp(s.cut, 0, 16),
    fs: clamp(s.fs ?? DEFAULTS.fs, 12, 18),
    density: oneOf(s.density, ["compact", "normal", "roomy"], DEFAULTS.density),
    font: oneOf(s.font, ["plex", "system", "dyslexia"], DEFAULTS.font),
    pal,
    tabs: {
      cut: t.cut === undefined ? DEFAULTS.tabs.cut : !!t.cut,
      mark: oneOf(t.mark, ["top", "left", "bottom", "none"], DEFAULTS.tabs.mark),
      closeAlways: !!t.closeAlways,
      width: oneOf(t.width, ["narrow", "normal", "wide"], DEFAULTS.tabs.width),
    },
    reduceMotion: !!s.reduceMotion,
    // The high contrast looks stay plain unless the person picks an effect.
    effect: oneOf(s.effect, EFFECTS, /^contrast/.test(s.preset) ? "flat" : DEFAULTS.effect),
  };
}

// Mixes two hex colours: t = 0 gives a, t = 1 gives b. The same maths as CSS color-mix in srgb.
export function mixHex(a, b, t) {
  const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const x = n(a), y = n(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

// The colour stops of a surface under an effect, top to bottom. Each stop goes as far from the surface as it can while the
// text on it stays at 4.5:1 and every protection badge at 3:1, so an effect is as strong as the palette allows. Light
// palettes are shaded with the accent and the text colour, because mixing white into a white toolbar shows nothing.
export function effectStops(effect, r) {
  const base = r.pal.surface;
  const light = r.scheme === "light";
  const badges = Object.values(levelColors(r));
  const reads = c => contrast(r.pal.text, c) >= 4.5 && badges.every(b => contrast(b, c) >= 3);
  const toward = (target, most) => {
    for (let t = most; t > 0; t -= 0.02) {
      const c = mixHex(base, target, t);
      if (reads(c)) {
        return c;
      }
    }
    return base;
  };
  const tint = r.accent;
  const shade = light ? r.pal.text : "#000000";
  const glint = light ? "#ffffff" : mixHex(tint, "#ffffff", 0.5);
  switch (effect) {
    case "gradient": return light ? [base, toward(tint, 0.3)] : [toward(tint, 0.36), base];
    case "shine": return light ? [toward(glint, 0.9), toward(tint, 0.12), toward(tint, 0.26), base] : [toward(glint, 0.34), toward(glint, 0.16), base, base];
    case "metal": return light ? [toward(glint, 0.9), toward(shade, 0.2), toward(glint, 0.9), toward(shade, 0.12), base]
      : [toward(glint, 0.32), toward(shade, 0.5), toward(glint, 0.24), toward(shade, 0.35), toward(glint, 0.14)];
    default: return [base];
  }
}

function effectCss(effect, r) {
  const st = effectStops(effect, r);
  if (st.length === 1) {
    return "none";
  }
  // Shine has a hard edge at the middle, like light on a disc. Gradient and metal fade.
  const at = { gradient: ["0%", "100%"], shine: ["0%", "46%", "46%", "100%"], metal: ["0%", "28%", "50%", "74%", "100%"] }[effect];
  return `linear-gradient(180deg,${st.map((c, i) => `${c} ${at[i]}`).join(",")})`;
}

// A link colour that reads on every surface a link can sit on: the accent when it does, or the text colour.
export function linkColor(r) {
  const on = [r.pal.surface, r.pal.surface2, r.pal.surface3];
  return on.every(c => contrast(r.accent, c) >= 4.5) ? r.accent : r.pal.text;
}

// The colour of each protection level's badge, per palette: Standard uses the text colour, Strict the accent, Maximum a
// warning colour, a Tor window its own Tor accent. Each is at least 3:1 on the toolbar, as a control must be.
export function levelColors(r) {
  const light = r.scheme === "light";
  return {
    standard: r.pal.text,
    strict: r.accent,
    torlevel: r.preset === "contrastlight" ? "#7a3d00" : light ? "#7a4f00" : "#ffc857",
    tor: torAccent(r).accent,
  };
}

// WCAG 2.2 contrast ratio between two hex colours.
export function luminance(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
// Black or white text on a colour, whichever reads better.
export function inkFor(hex) {
  return contrast(hex, "#000000") >= contrast(hex, "#ffffff") ? "#000000" : "#ffffff";
}

// The state with the preset filled in: every value the style sheet needs.
export function resolve(state) {
  const s = sanitize(state);
  const base = PRESETS[s.preset];
  const pal = { ...Object.fromEntries(PAL_KEYS.map(k => [k, base[k]])), ...s.pal };
  const accent = s.accent || base.accent;
  return {
    ...s,
    name: base.name,
    scheme: base.scheme,
    pal,
    accent,
    ink: s.accent ? inkFor(accent) : base.ink,
    cutPx: s.cut === null ? base.cut : s.cut,
  };
}

// The Tor window's own accent (design/prototype/styles.css, --tor and --tor-ink), so it can be told apart at a glance.
// Cyan on dark palettes, a deep teal on light ones, a lighter cyan in high contrast. Every pair is at least 4.5:1.
export function torAccent(r) {
  if (r.preset === "contrast") {
    return { accent: "#7df0ff", ink: "#021820" };
  }
  return r.scheme === "light" ? { accent: "#05607a", ink: "#ffffff" } : { accent: "#4de1ff", ink: "#021820" };
}

// What the person should be told about their choices. Every pair is measured, none is assumed.
export function checks(state) {
  const r = resolve(state);
  const pairs = [
    ["Text on the background", r.pal.text, r.pal.bg, 4.5],
    ["Text on a panel", r.pal.text, r.pal.surface, 4.5],
    ["Dim text on a panel", r.pal.dim, r.pal.surface, 4.5],
    ["Accent on a panel", r.accent, r.pal.surface, 3],
    ["Control borders on a panel", r.pal.bstrong, r.pal.surface, 3],
    ["Text on the accent", r.ink, r.accent, 4.5],
    ["Page titles in the address bar list", r.pal.text, r.pal.surface2, 4.5],
    ["The selected row in that list", r.pal.text, r.pal.surface3, 4.5],
    ["Links in that list", linkColor(r), r.pal.surface2, 4.5],
    ["Links on the selected row", linkColor(r), r.pal.surface3, 4.5],
    ...[...new Set(effectStops(r.effect, r))].filter(c => c !== r.pal.surface)
      .map(c => [`Text on the ${r.effect} effect (${c})`, r.pal.text, c, 4.5]),
    ...Object.entries(levelColors(r)).map(([k, c]) => [`The ${k} badge on the toolbar`, c, r.pal.surface, 3]),
  ];
  return pairs.map(([name, fg, bg, min]) => {
    const ratio = contrast(fg, bg);
    return { name, ratio: Math.round(ratio * 100) / 100, min, ok: ratio >= min };
  });
}

const FONTS = {
  plex: '"IBM Plex Sans", system-ui, sans-serif',
  system: "system-ui, sans-serif",
  dyslexia: "Verdana, Tahoma, 'Trebuchet MS', sans-serif",
};
const DENSITY = { compact: 28, normal: 34, roomy: 40 };
const TAB_WIDTH = { narrow: 90, normal: 120, wide: 180 };

// CSS variables for Painz's own pages (they use the names of design/prototype/styles.css).
export function pageVars(state) {
  const r = resolve(state);
  return {
    scheme: r.scheme,
    vars: {
      "--bg": r.pal.bg, "--surface": r.pal.surface, "--surface2": r.pal.surface2, "--surface3": r.pal.surface3,
      "--text": r.pal.text, "--dim": r.pal.dim, "--line": r.pal.line, "--bstrong": r.pal.bstrong,
      "--accent": r.accent, "--accent-text": r.accent, "--accent-ink": r.ink,
      "--cut": `${r.cutPx}px`, "--fs": `${r.fs}px`, "--row-h": `${DENSITY[r.density]}px`,
      "--ui": FONTS[r.font],
    },
  };
}

// Everything about a look that is a value. A change of palette, effect, accent or size only sets these on the window, so
// it shows on the next frame and Firefox does not have to read a new style sheet.
export function windowVars(state) {
  const r = resolve(state);
  const p = r.pal;
  const tor = torAccent(r);
  const level = levelColors(r);
  const cut = r.tabs.cut ? Math.max(0, r.cutPx * 1.6) : 0;
  return {
    "--painz-bg": p.bg, "--painz-surface": p.surface, "--painz-surface2": p.surface2, "--painz-surface3": p.surface3,
    "--painz-text": p.text, "--painz-dim": p.dim, "--painz-line": p.line, "--painz-bstrong": p.bstrong,
    "--painz-accent": r.accent, "--painz-ink": r.ink, "--painz-link": linkColor(r),
    "--painz-tor-accent": tor.accent, "--painz-tor-ink": tor.ink,
    "--painz-level-standard": level.standard, "--painz-level-strict": level.strict,
    "--painz-level-torlevel": level.torlevel, "--painz-level-tor": level.tor,
    "--painz-effect": effectCss(r.effect, r), "--painz-scheme": r.scheme,
    "--painz-cut": `${r.cutPx}px`, "--painz-tab-cut": `${cut}px`, "--painz-fs": `${r.fs}px`,
    "--painz-tab-h": `${DENSITY[r.density]}px`, "--painz-tab-w": `${TAB_WIDTH[r.tabs.width]}px`,
    "--painz-font": FONTS[r.font],
  };
}

// The rules, which read the values above. The text is the same for most changes: only the tab mark, the close buttons,
// the corner cut switch, the Painz font and reduced motion alter it. Firefox's own token names were checked against the
// ESR 153 source (docs/MISTAKES.md, "Colours that Firefox no longer reads").
export function windowSheet(state) {
  const r = resolve(state);
  const mark = {
    top: "inset 0 2px 0 var(--painz-accent)",
    left: "inset 2px 0 0 var(--painz-accent)",
    bottom: "inset 0 -2px 0 var(--painz-accent)",
    none: "none",
  }[r.tabs.mark];
  const font = r.font === "plex"
    ? '@font-face{font-family:"IBM Plex Sans";font-weight:400;src:url("chrome://browser/content/painz/fonts/ibm-plex-sans-latin-400-normal.woff2") format("woff2")}' +
      '@font-face{font-family:"IBM Plex Sans";font-weight:600;src:url("chrome://browser/content/painz/fonts/ibm-plex-sans-latin-600-normal.woff2") format("woff2")}'
    : "";
  return `${font}
:root{
  --toolbar-background-color:var(--painz-surface) !important;--toolbar-text-color:var(--painz-text) !important;
  --toolbar-field-background-color:var(--painz-surface2) !important;--toolbar-field-text-color:var(--painz-text) !important;
  --toolbar-field-border-color:var(--painz-bstrong) !important;--toolbar-field-border-color-focus:var(--painz-accent) !important;
  --toolbar-field-background-color-focus:var(--painz-surface2) !important;--toolbar-field-text-color-focus:var(--painz-text) !important;
  --lwt-accent-color:var(--painz-bg) !important;--lwt-text-color:var(--painz-text) !important;
  --tab-background-color-selected:var(--painz-surface3) !important;--tab-selected-textcolor:var(--painz-text) !important;
  --panel-background-color:var(--painz-surface) !important;--panel-text-color:var(--painz-text) !important;--panel-border-color:var(--painz-bstrong) !important;
  --sidebar-background-color:var(--painz-surface) !important;--sidebar-text-color:var(--painz-text) !important;
  --toolbarbutton-icon-fill:var(--painz-text) !important;
  --urlbar-box-background-color:var(--painz-surface3) !important;--urlbar-box-text-color:var(--painz-text) !important;
  --urlbar-box-background-color-focus:var(--painz-surface3) !important;--urlbar-box-background-color-hover:var(--painz-surface3) !important;
  --urlbar-box-background-color-active:var(--painz-surface3) !important;--urlbar-box-text-color-hover:var(--painz-text) !important;
  --toolbarbutton-background-color-hover:var(--painz-surface3) !important;--toolbarbutton-background-color-active:var(--painz-surface3) !important;
  --urlbarview-background-color-hover:var(--painz-surface3) !important;--urlbarview-background-color-selected:var(--painz-surface3) !important;
  --urlbarview-text-color-selected:var(--painz-text) !important;--urlbarview-text-color-action:var(--painz-link) !important;
  --urlbarview-separator-color:var(--painz-line) !important;--urlbarView-secondary-text-color:var(--painz-text) !important;
  --link-color:var(--painz-link) !important;--focus-outline-color:var(--painz-accent) !important;
  --tab-min-height:var(--painz-tab-h) !important;--tab-min-width:var(--painz-tab-w) !important;
  color-scheme:var(--painz-scheme) !important;
}
:root:is([painz-tor],[painz-tor-tab]){--painz-accent:var(--painz-tor-accent) !important;--painz-ink:var(--painz-tor-ink) !important}
:root:is([painz-tor],[painz-tor-tab]) :is(#userContext-label,#userContext-indicator,#userContext-icons){color:var(--painz-accent) !important;fill:var(--painz-accent) !important}
:root[painz-tor] .tab-context-line,:root[painz-tor-tab] .tabbrowser-tab[selected] .tab-context-line{background-color:var(--painz-accent) !important}
notification-message{background-color:var(--painz-surface2) !important;color:var(--painz-text) !important;border:1px solid var(--painz-bstrong) !important;border-radius:0 !important;box-shadow:none !important;font-family:var(--painz-font) !important;font-size:var(--painz-fs) !important;
  --message-bar-icon-color:var(--painz-accent) !important;--info-icon-color:var(--painz-accent) !important;--message-bar-text-color:var(--painz-text) !important}
notification-message::before{background:var(--painz-accent) !important;border-radius:0 !important}
notification-message button.notification-button{appearance:none !important;background-color:var(--painz-accent) !important;color:var(--painz-ink) !important;border:0 !important;border-radius:0 !important;padding:5px 14px !important;font:600 var(--painz-fs) var(--painz-font) !important}
notification-message button.notification-button:is(:hover,:focus-visible){outline:2px solid var(--painz-text) !important;outline-offset:2px !important}
#navigator-toolbox,#TabsToolbar{background-color:var(--painz-bg) !important}
#sidebar-main,sidebar-main,#sidebar-box,#vertical-tabs{background-color:var(--painz-surface) !important;color:var(--painz-text) !important}
#nav-bar,#PersonalToolbar,toolbar{background-color:var(--painz-surface) !important;color:var(--painz-text) !important}
#nav-bar,#PersonalToolbar,#sidebar-main,sidebar-main{background-image:var(--painz-effect) !important}
.tools-and-extensions,.bottom-actions{border-top:1px solid var(--painz-line) !important;padding-top:6px !important}
.tab-background{min-height:var(--painz-tab-h) !important}
${r.tabs.cut && r.cutPx ? ".tab-background{clip-path:polygon(var(--painz-tab-cut) 0,100% 0,100% calc(100% - var(--painz-tab-cut)),calc(100% - var(--painz-tab-cut)) 100%,0 100%,0 var(--painz-tab-cut)) !important}" : ""}
.tab-background:is([selected],[multiselected]){background-color:var(--painz-surface3) !important;box-shadow:${mark} !important}
#tabbrowser-tabs[orient="vertical"] .tab-background:is([selected],[multiselected]){box-shadow:${r.tabs.mark === "none" ? "none" : "inset 3px 0 0 var(--painz-accent)"} !important}
.tabbrowser-tab[selected]{color:var(--painz-text) !important}
.tabbrowser-tab:not([selected]){color:var(--painz-dim) !important}
.tabbrowser-tab:hover:not([selected]) .tab-background{background-color:var(--painz-surface2) !important}
${r.tabs.closeAlways ? ".tabbrowser-tab:not([pinned]) .tab-close-button{display:flex !important;visibility:visible !important}" : ""}
.toolbarbutton-icon,.toolbarbutton-1{color:var(--painz-text) !important;fill:var(--painz-text) !important}
#painz-statusbar{display:flex;gap:18px;align-items:center;padding:2px 12px;min-height:22px;background-color:var(--painz-surface2) !important;color:var(--painz-dim) !important;border-top:1px solid var(--painz-line) !important;font:12px "IBM Plex Mono",ui-monospace,monospace !important}
#painz-statusbar[data-net="tor"] #painz-status-net{color:var(--painz-text) !important}
#urlbar-background,.urlbar-background{background-color:var(--painz-surface2) !important;border:1px solid var(--painz-bstrong) !important}
#urlbar[focused] > .urlbar-background{border-color:var(--painz-accent) !important}
#urlbar-input,.urlbar-input,.urlbarView,.urlbarView-title,.urlbarView-tags{color:var(--painz-text) !important}
#urlbar-input::placeholder,.urlbar-input::placeholder,.searchbar-textbox::placeholder{color:var(--painz-dim) !important;opacity:1 !important}
.urlbarView-url,.urlbarView-action{color:var(--painz-link) !important}
panel,menupopup,.panel-arrowcontent{background-color:var(--painz-surface) !important;color:var(--painz-text) !important;border-color:var(--painz-bstrong) !important}
menuitem:hover,menu:hover,.subviewbutton:hover{background-color:var(--painz-surface3) !important}
toolbarbutton,#urlbar,.tab-label,menuitem,menu,label,description,.panel-subview-body{font-family:var(--painz-font) !important;font-size:var(--painz-fs) !important}
${r.reduceMotion ? "*,*::before,*::after{animation:none !important;transition:none !important}" : ""}
`;
}

// The whole look as one style sheet, for the screenshot tools and the tests.
// The colours of Firefox's own pages (Settings, Add-ons, Passwords, error pages, the history window). Without this they are
// white with blue buttons in the middle of a dark palette. It sets the names of Firefox's design system, so every page
// follows. about:blank is left out: sites use it for their own empty frames.
export function builtinPagesSheet(state) {
  const r = resolve(state);
  const p = r.pal;
  const rule = names => names.map(([k, v]) => `--${k}:${v} !important;`).join("");
  return `@-moz-document regexp("about:(?!blank|srcdoc).+"), url-prefix("chrome://browser/content/places/") {
  :root{color-scheme:${r.scheme} !important;${rule([
    ["background-color-canvas", p.bg], ["background-color-box", p.surface], ["background-color-list-item-hover", p.surface3],
    ["text-color", p.text], ["text-color-deemphasized", p.dim], ["icon-color", p.text],
    ["border-color", p.bstrong], ["border-color-deemphasized", p.line], ["border-color-interactive", p.bstrong],
    ["card-border-color", p.line], ["sidebar-border-color", p.line],
    ["color-accent-primary", r.accent], ["color-accent-primary-hover", mixHex(r.accent, p.text, 0.18)],
    ["color-accent-primary-active", mixHex(r.accent, p.text, 0.3)], ["color-accent-primary-selected", r.accent],
    ["button-text-color-primary", r.ink], ["button-text-color", p.text], ["button-background-color", p.surface3],
    ["button-background-color-hover", mixHex(p.surface3, p.text, 0.1)], ["button-background-color-active", mixHex(p.surface3, p.text, 0.18)],
    ["input-text-background-color", p.surface2], ["input-text-color", p.text],
    ["link-color", linkColor(r)], ["link-color-hover", linkColor(r)], ["link-color-active", linkColor(r)],
    ["focus-outline-color", r.accent], ["table-header-background-color", p.surface3], ["table-header-text-color", p.text],
    ["table-row-background-color", p.surface], ["table-row-background-color-alternate", p.surface2],
    ["toolbar-background-color", p.surface], ["toolbar-text-color", p.text],
    ["toolbar-field-background-color", p.surface2], ["toolbar-field-text-color", p.text],
    ["sidebar-background-color", p.surface], ["sidebar-text-color", p.text],
  ])}}
  :root, body{background-color:${p.bg} !important;color:${p.text} !important;}
}
@-moz-document url-prefix("about:firefoxview") {
  :root{${rule([
    ["fxview-background-color", p.bg], ["fxview-background-color-secondary", p.surface], ["fxview-text-primary-color", p.text],
    ["fxview-text-secondary-color", p.dim], ["fxview-text-color-hover", p.text], ["fxview-primary-action-background", linkColor(r)],
    ["fxview-element-background-hover", p.surface3], ["fxview-element-background-active", p.surface3],
    ["fxview-indicator-stroke-color-hover", p.bstrong],
  ])}}
}
@-moz-document url-prefix("chrome://browser/content/places/") {
  #placesToolbox, #placesToolbar, #placesView, #placesList, #placeContent, #detailsPane, #infoPane, #contentView, tree, treechildren, treecols, treecol{
    background-color:${p.surface} !important;color:${p.text} !important;border-color:${p.line} !important;}
}
@-moz-document url-prefix("about:privatebrowsing") {
  html.private, html.private body{background:${p.bg} !important;}
  content-search-handoff-ui{${rule([
    ["content-search-handoff-ui-background-color", p.surface2], ["content-search-handoff-ui-color", p.text],
    ["content-search-handoff-ui-unfocused-border-color", p.bstrong], ["content-search-handoff-ui-fakefocus-border-color", r.accent],
  ])}}
  .info-border{background:none !important;box-shadow:none !important;padding:0 !important;}
  .promo, .info{background-color:${p.surface} !important;border-color:${p.bstrong} !important;box-shadow:none !important;}
}`;
}
export function buildCss(state) {
  return `:root{${Object.entries(windowVars(state)).map(([k, v]) => `${k}:${v}`).join(";")}}\n${windowSheet(state)}`;
}

export function exportTheme(state) {
  return JSON.stringify({ painzTheme: 1, ...sanitize(state) }, null, 2);
}
export function importTheme(text) {
  const v = JSON.parse(text);
  if (!v || v.painzTheme !== 1) {
    throw new Error("That is not a Painz theme file.");
  }
  return sanitize(v);
}

// ---- browser integration (not used in the tests) ----

export const PainzTheme = {
  PREF,
  get() {
    try {
      return sanitize(JSON.parse(Services.prefs.getStringPref(PREF, "{}")));
    } catch (e) {
      return sanitize({});
    }
  },
  set(patch) {
    const cur = this.get();
    const next = sanitize({ ...cur, ...patch, tabs: { ...cur.tabs, ...(patch.tabs || {}) }, pal: patch.pal === undefined ? cur.pal : patch.pal });
    Services.prefs.setStringPref(PREF, JSON.stringify(next));
    return next;
  },
  reset() {
    Services.prefs.clearUserPref(PREF);
  },

  applyToWindow(win) {
    try {
      const state = this.get();
      const root = win.document.documentElement;
      for (const [k, v] of Object.entries(windowVars(state))) {
        root.style.setProperty(k, v);
      }
      // The rules are loaded again only when their text changed, which a change of palette or effect never does.
      const css = windowSheet(state);
      if (win.__painzCss === css) {
        return;
      }
      const wu = win.windowUtils;
      const old = win.__painzSheet;
      const uri = "data:text/css;charset=utf-8," + encodeURIComponent(css);
      wu.loadSheetUsingURIString(uri, wu.USER_SHEET);
      if (old) {
        wu.removeSheetUsingURIString(old, wu.USER_SHEET);
      }
      win.__painzSheet = uri;
      win.__painzCss = css;
    } catch (ex) {
      console.error("Painz theme could not be applied:", ex);
    }
  },
  // Registered for the whole program, so it reaches pages in every process and every window.
  applyToBuiltinPages() {
    try {
      const sss = Cc["@mozilla.org/content/style-sheet-service;1"].getService(Ci.nsIStyleSheetService);
      const uri = Services.io.newURI("data:text/css;charset=utf-8," + encodeURIComponent(builtinPagesSheet(this.get())));
      if (this.pagesSheet?.spec === uri.spec) {
        return;
      }
      sss.loadAndRegisterSheet(uri, sss.USER_SHEET);
      if (this.pagesSheet) {
        sss.unregisterSheet(this.pagesSheet, sss.USER_SHEET);
      }
      this.pagesSheet = uri;
    } catch (ex) {
      console.error("Painz colours could not be applied to the built-in pages:", ex);
    }
  },
  applyAll() {
    this.applyToBuiltinPages();
    for (const win of Services.wm.getEnumerator("navigator:browser")) {
      this.applyToWindow(win);
    }
  },
  init() {
    if (this.inited) {
      return;
    }
    this.inited = true;
    Services.obs.addObserver({ observe: subject => this.applyToWindow(subject) }, "browser-delayed-startup-finished");
    Services.prefs.addObserver(PREF, { observe: () => this.applyAll() });
    this.applyAll();
  },

  // For Painz's own pages: set the colour variables on the document and keep them current.
  applyToPage(doc) {
    const paint = () => {
      const { scheme, vars } = pageVars(this.get());
      for (const [k, v] of Object.entries(vars)) {
        doc.documentElement.style.setProperty(k, v);
      }
      doc.documentElement.setAttribute("data-theme", scheme);
    };
    paint();
    const observer = { observe: paint };
    Services.prefs.addObserver(PREF, observer);
    // A closed page stops listening. Without this every page ever opened repainted on each change.
    doc.defaultView.addEventListener("unload", () => Services.prefs.removeObserver(PREF, observer), { once: true });
  },
};
