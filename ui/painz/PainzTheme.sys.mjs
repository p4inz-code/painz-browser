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
  effect: "flat", // flat | gradient | shine | metal, for the toolbar and sidebar surfaces (decision 58)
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
    effect: oneOf(s.effect, EFFECTS, DEFAULTS.effect),
  };
}

// Mixes two hex colours: t = 0 gives a, t = 1 gives b. The same maths as CSS color-mix in srgb.
export function mixHex(a, b, t) {
  const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const x = n(a), y = n(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

// The colour stops of a surface under an effect, lightest to darkest last. Kept small, so text stays readable on every
// stop; checks() tests text against each of them.
export function effectStops(effect, base) {
  switch (effect) {
    case "gradient": return [mixHex(base, "#ffffff", 0.07), base];
    case "shine": return [mixHex(base, "#ffffff", 0.14), base, base];
    case "metal": return [mixHex(base, "#ffffff", 0.16), base, mixHex(base, "#000000", 0.1), mixHex(base, "#ffffff", 0.08)];
    default: return [base];
  }
}

function effectCss(effect, base) {
  const st = effectStops(effect, base);
  if (st.length === 1) {
    return "none";
  }
  const at = { gradient: ["0%", "100%"], shine: ["0%", "48%", "100%"], metal: ["0%", "38%", "62%", "100%"] }[effect];
  return `linear-gradient(180deg,${st.map((c, i) => `${c} ${at[i]}`).join(",")})`;
}

// The colour of each protection level's badge, per palette: Standard uses the text colour, Strict the accent, Tor-level a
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
    ...[...new Set(effectStops(r.effect, r.pal.surface))].filter(c => c !== r.pal.surface)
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

// The style sheet for the browser window.
export function buildCss(state) {
  const r = resolve(state);
  const p = r.pal;
  const tabCut = r.tabs.cut ? Math.max(0, r.cutPx * 1.6) : 0;
  const markShadow = {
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
  --painz-bg:${p.bg};--painz-surface:${p.surface};--painz-surface2:${p.surface2};--painz-surface3:${p.surface3};
  --painz-text:${p.text};--painz-dim:${p.dim};--painz-line:${p.line};--painz-bstrong:${p.bstrong};
  --painz-accent:${r.accent};--painz-ink:${r.ink};--painz-cut:${r.cutPx}px;--painz-fs:${r.fs}px;--painz-tab-h:${DENSITY[r.density]}px;
  --painz-font:${FONTS[r.font]};
  --toolbar-bgcolor:${p.surface} !important;--toolbar-color:${p.text} !important;
  --toolbar-field-background-color:${p.surface2} !important;--toolbar-field-color:${p.text} !important;
  --toolbar-field-border-color:${p.bstrong} !important;--toolbar-field-focus-background-color:${p.surface2} !important;
  --toolbar-field-focus-color:${p.text} !important;--lwt-accent-color:${p.bg} !important;--lwt-text-color:${p.text} !important;
  --tab-selected-bgcolor:${p.surface3} !important;--tab-selected-textcolor:${p.text} !important;
  --arrowpanel-background:${p.surface} !important;--arrowpanel-color:${p.text} !important;--arrowpanel-border-color:${p.bstrong} !important;
  --focus-outline-color:${r.accent} !important;--toolbarbutton-hover-background:${p.surface3} !important;
  --tab-min-height:${DENSITY[r.density]}px !important;--tab-min-width:${TAB_WIDTH[r.tabs.width]}px !important;
  color-scheme:${r.scheme} !important;
}
:root[painz-tor]{--painz-accent:${torAccent(r).accent} !important;--painz-ink:${torAccent(r).ink} !important}
#navigator-toolbox,#TabsToolbar{background-color:${p.bg} !important}
#sidebar-main,sidebar-main,#sidebar-box,#sidebar-main .tools-and-extensions,#vertical-tabs{background-color:${p.surface} !important;color:${p.text} !important}
#nav-bar,#PersonalToolbar,toolbar{background-color:${p.surface} !important;color:${p.text} !important}
#nav-bar,#PersonalToolbar,#sidebar-main,sidebar-main{background-image:${effectCss(r.effect, p.surface)} !important}
:root{--painz-level-standard:${levelColors(r).standard};--painz-level-strict:${levelColors(r).strict};--painz-level-torlevel:${levelColors(r).torlevel};--painz-level-tor:${levelColors(r).tor}}
toolbarbutton:hover:not([disabled]){background-color:${p.surface3} !important}
.tab-background{min-height:${DENSITY[r.density]}px !important;${tabCut ? `clip-path:polygon(${tabCut}px 0,100% 0,100% calc(100% - ${tabCut}px),calc(100% - ${tabCut}px) 100%,0 100%,0 ${tabCut}px) !important;` : ""}}
.tab-background:is([selected],[multiselected]){background-color:${p.surface3} !important;box-shadow:${markShadow} !important}
#tabbrowser-tabs[orient="vertical"] .tab-background:is([selected],[multiselected]){box-shadow:${r.tabs.mark === "none" ? "none" : "inset 3px 0 0 var(--painz-accent)"} !important}
.tabbrowser-tab[selected]{color:${p.text} !important}
.tabbrowser-tab:not([selected]){color:${p.dim} !important}
.tabbrowser-tab:hover:not([selected]) .tab-background{background-color:${p.surface2} !important}
${r.tabs.closeAlways ? ".tabbrowser-tab:not([pinned]) .tab-close-button{display:flex !important;visibility:visible !important}" : ""}
.toolbarbutton-icon,.toolbarbutton-1{color:${p.text} !important;fill:${p.text} !important}
#painz-statusbar{display:flex;gap:18px;align-items:center;padding:2px 12px;min-height:22px;background-color:${p.surface2} !important;color:${p.dim} !important;border-top:1px solid ${p.line} !important;font:12px "IBM Plex Mono",ui-monospace,monospace !important}
#painz-statusbar[data-net="tor"] #painz-status-net{color:${p.text} !important}
#urlbar-background,.urlbar-background{background-color:${p.surface2} !important;border:1px solid ${p.bstrong} !important}
#urlbar[focused] > .urlbar-background{border-color:${r.accent} !important}
#urlbar-input,.urlbar-input{color:${p.text} !important}
panel,menupopup,.panel-arrowcontent{background-color:${p.surface} !important;color:${p.text} !important;border-color:${p.bstrong} !important}
menuitem:hover,menu:hover,.subviewbutton:hover{background-color:${p.surface3} !important}
toolbarbutton,#urlbar,.tab-label,menuitem,menu,label,description,.panel-subview-body{font-family:${FONTS[r.font]} !important;font-size:${r.fs}px !important}
${r.reduceMotion ? "*,*::before,*::after{animation:none !important;transition:none !important}" : ""}
`;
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
      const wu = win.windowUtils;
      if (win.__painzSheet) {
        wu.removeSheetUsingURIString(win.__painzSheet, wu.USER_SHEET);
      }
      const uri = "data:text/css;charset=utf-8," + encodeURIComponent(buildCss(this.get()));
      wu.loadSheetUsingURIString(uri, wu.USER_SHEET);
      win.__painzSheet = uri;
    } catch (ex) {
      console.error("Painz theme could not be applied:", ex);
    }
  },
  applyAll() {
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
    Services.prefs.addObserver(PREF, { observe: paint });
  },
};
