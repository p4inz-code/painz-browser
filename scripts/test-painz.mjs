// Unit tests for the parts of ui/painz that do not need the browser. Run: node scripts/test-painz.mjs
import assert from "node:assert/strict";
import { levelOf, withLevel, parseList, LEVELS } from "../ui/painz/PainzShield.sys.mjs";
import { readTorLog, makeTorrc } from "../ui/painz/PainzTor.sys.mjs";
import { sanitize, resolve, checks, buildCss, pageVars, exportTheme, importTheme, contrast, inkFor, PRESETS, DEFAULTS } from "../ui/painz/PainzTheme.sys.mjs";

let n = 0;
const t = (name, fn) => { fn(); n++; console.log("ok", name); };

t("an unknown site is standard", () => assert.equal(levelOf([], "example.com"), "standard"));
t("strict is stored and read back", () => {
  const l = withLevel([], "example.com", "strict");
  assert.equal(l.length, 1);
  assert.equal(levelOf(l, "example.com"), "strict");
});
t("standard removes the entry", () => {
  const l = withLevel(withLevel([], "example.com", "torlevel"), "example.com", "standard");
  assert.equal(l.length, 0);
});
t("other sites are kept", () => {
  const l = withLevel(withLevel([], "a.example", "strict"), "b.example", "torlevel");
  assert.equal(levelOf(l, "a.example"), "strict");
  assert.equal(levelOf(l, "b.example"), "torlevel");
});
t("a third-party entry for the same site is not touched", () => {
  const base = [{ firstPartyDomain: "a.example", thirdPartyDomain: "cdn.example", overrides: "+AllTargets" }];
  const l = withLevel(base, "a.example", "strict");
  assert.equal(l.length, 2);
});
t("bad input throws", () => {
  assert.throws(() => withLevel([], "not a domain", "strict"));
  assert.throws(() => withLevel([], "example.com", "max"));
});
t("broken JSON reads as an empty list", () => assert.deepEqual(parseList("{nope"), []));
t("strict keeps the accessibility settings", () => {
  for (const k of ["CSSPrefersColorScheme", "CSSPrefersReducedMotion", "CSSPrefersContrast"]) assert.ok(LEVELS.strict.includes("-" + k));
});
t("tor log: not ready yet", () => assert.deepEqual(readTorLog("Bootstrapped 10% (conn)"), { ready: false, socksPort: null }));
t("tor log: ready with a port", () => {
  const r = readTorLog("Opened Socks listener connection (ready) on 127.0.0.1:41253\nBootstrapped 100% (done): Done");
  assert.deepEqual(r, { ready: true, socksPort: 41253 });
});
t("torrc is client-only and logs to the file", () => {
  const rc = makeTorrc({ dataDir: "/d", logFile: "/d/tor.log" });
  assert.ok(rc.includes("ClientOnly 1") && rc.includes("SocksPort auto") && rc.includes("Log notice file /d/tor.log") && !rc.includes("GeoIPFile"));
});
t("theme: garbage becomes the defaults", () => {
  const s = sanitize({ preset: "nope", accent: "red", cut: 99, fs: 2, density: "huge", font: "comic", tabs: { mark: "diagonal" } });
  assert.equal(s.preset, DEFAULTS.preset); assert.equal(s.accent, null); assert.equal(s.cut, 16); assert.equal(s.fs, 12);
  assert.equal(s.density, "normal"); assert.equal(s.font, "plex"); assert.equal(s.tabs.mark, "top");
});
t("theme: a custom accent gets readable ink", () => {
  for (const c of ["#ffe600", "#5b2fd0", "#7dff6a", "#101010"]) assert.ok(contrast(c, inkFor(c)) >= 4.5, c);
});
t("theme: every preset meets the contrast rules for text and controls", () => {
  for (const k of Object.keys(PRESETS)) for (const c of checks({ preset: k })) assert.ok(c.ok, `${k}: ${c.name} is ${c.ratio}, needs ${c.min}`);
});
t("theme: overrides win over the preset", () => {
  const r = resolve({ preset: "nord", pal: { bg: "#000000" }, accent: "#ff0000", cut: 0 });
  assert.equal(r.pal.bg, "#000000"); assert.equal(r.accent, "#ff0000"); assert.equal(r.cutPx, 0); assert.equal(r.pal.text, PRESETS.nord.text);
});
t("theme: the style sheet carries the choices", () => {
  const css = buildCss({ preset: "painz", accent: "#112233", tabs: { mark: "left", closeAlways: true }, reduceMotion: true });
  assert.ok(css.includes("--painz-accent:#112233") && css.includes("inset 2px 0 0") && css.includes("tab-close-button") && css.includes("animation:none"));
  assert.ok(!/undefined|NaN/.test(css));
});
t("theme: export and import round trip, and reject other files", () => {
  const s = sanitize({ preset: "tokyo", accent: "#abcdef", fs: 15, tabs: { width: "wide" } });
  assert.deepEqual(importTheme(exportTheme(s)), s);
  assert.throws(() => importTheme('{"hello":1}'));
});
t("theme: page variables use the prototype's names", () => {
  const { vars, scheme } = pageVars({ preset: "paper" });
  assert.equal(scheme, "light"); assert.ok(vars["--bg"] && vars["--surface3"] && vars["--accent-ink"]);
});
console.log(`${n} tests passed`);
