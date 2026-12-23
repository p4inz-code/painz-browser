// Unit tests for the parts of ui/painz that do not need the browser. Run: node scripts/test-painz.mjs
import assert from "node:assert/strict";
import { levelOf, withLevel, parseList, LEVELS } from "../ui/painz/PainzShield.sys.mjs";
import { commandList, filterCommands } from "../ui/painz/PainzPalette.sys.mjs";
import { validName, listFrom, COLORS } from "../ui/painz/PainzWorkspaces.sys.mjs";
import { ONION_ENGINES, isOnionUrl } from "../ui/painz/PainzSearch.sys.mjs";
import { onionTarget, pageKey } from "../ui/painz/PainzOnion.sys.mjs";
import { statusFor } from "../ui/painz/PainzStatus.sys.mjs";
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
t("status: the site level wins, then the global level, then standard", () => {
  assert.deepEqual(statusFor({ host: "a.example", list: [{ firstPartyDomain: "a.example", overrides: LEVELS.torlevel }], globalOverrides: "", torContainer: false }), { fp: "torlevel", net: "direct", level: "torlevel" });
  assert.equal(statusFor({ host: "b.example", list: [], globalOverrides: LEVELS.strict, torContainer: false }).fp, "strict");
  assert.equal(statusFor({ host: "", list: [], globalOverrides: "", torContainer: true }).net, "tor");
  assert.equal(statusFor({ host: "b.example", list: [], globalOverrides: "+Weird", torContainer: false }).fp, "custom");
});
t("palette: ids are unique and every command has words", () => {
  const l = commandList({ tor: true });
  assert.equal(new Set(l.map(c => c.id)).size, l.length);
  assert.ok(l.every(c => c.label && c.words));
  assert.ok(l.some(c => c.id === "tor.window") && !commandList().some(c => c.id === "tor.window"));
});
t("palette: every typed word must match, in any order", () => {
  const l = commandList();
  assert.ok(filterCommands(l, "tab new").some(c => c.id === "tab.new"));
  assert.ok(filterCommands(l, "erase").some(c => c.id === "burn"));
  assert.equal(filterCommands(l, "zzzz").length, 0);
  assert.equal(filterCommands(l, "  ").length, l.length);
});
t("workspaces: names are checked, Personal comes first, the Tor container is hidden", () => {
  assert.ok(validName("Work") && validName("Shopping 2") && !validName("") && !validName("<b>") && !validName("x".repeat(40)));
  const l = listFrom([{ userContextId: 5, name: "Work", color: "blue" }, { userContextId: 6, name: "Painz Tor", color: "purple" }]);
  assert.deepEqual(l.map(w => w.name), ["Personal", "Work"]);
  assert.ok(COLORS.includes("blue"));
});
t("search: the onion engines have valid version 3 addresses and unique names", () => {
  assert.ok(ONION_ENGINES.every(e => isOnionUrl(e.url)));
  assert.equal(new Set(ONION_ENGINES.map(e => e.name)).size, ONION_ENGINES.length);
  assert.ok(!isOnionUrl("https://example.com/?q={searchTerms}") && !isOnionUrl("https://short.onion/?q={searchTerms}"));
});
const V3 = "http://" + "a".repeat(56) + ".onion/";
t("an HTTPS page may advertise a v3 onion address", () => assert.equal(onionTarget(V3 + "path?q=1", "https://example.com/x"), V3 + "path?q=1"));
t("an HTTP page may not advertise", () => assert.equal(onionTarget(V3, "http://example.com/"), null));
t("a v2 or malformed onion host is ignored", () => {
  assert.equal(onionTarget("http://abcdefghijklmnop.onion/", "https://example.com/"), null);
  assert.equal(onionTarget("http://" + "a".repeat(56) + ".onion.evil.com/", "https://example.com/"), null);
  assert.equal(onionTarget("not a url", "https://example.com/"), null);
});
t("other schemes and user info are ignored", () => {
  assert.equal(onionTarget("javascript:alert(1)", "https://example.com/"), null);
  assert.equal(onionTarget("ftp://" + "a".repeat(56) + ".onion/", "https://example.com/"), null);
  assert.equal(onionTarget("http://u:p@" + "a".repeat(56) + ".onion/", "https://example.com/"), null);
});
t("the page key drops the fragment", () => assert.equal(pageKey("https://example.com/a#b"), "https://example.com/a"));
console.log(`${n} tests passed`);
