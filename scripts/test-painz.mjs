// Unit tests for the parts of ui/painz that do not need the browser. Run: node scripts/test-painz.mjs
import assert from "node:assert/strict";
import { levelOf, withLevel, parseList, LEVELS } from "../ui/painz/PainzShield.sys.mjs";
import { commandList, filterCommands } from "../ui/painz/PainzPalette.sys.mjs";
import { validName, listFrom, COLORS } from "../ui/painz/PainzWorkspaces.sys.mjs";
import { ONION_ENGINES, isOnionUrl } from "../ui/painz/PainzSearch.sys.mjs";
import { onionTarget, pageKey } from "../ui/painz/PainzOnion.sys.mjs";
import { statusFor } from "../ui/painz/PainzStatus.sys.mjs";
import { readTorLog, makeTorrc, socksAuth, isLocalHost } from "../ui/painz/PainzTor.sys.mjs";
import { parseCircuitStatus, circuitFor, relayAddress, countryCode, controlPortFrom, splitReplies } from "../ui/painz/PainzTorControl.sys.mjs";
import { parseVersion, compareVersions, pickUpdate, assetFor, parseSha256, checkDue, DAY_MS } from "../ui/painz/PainzUpdate.sys.mjs";
import { sanitize, resolve, checks, buildCss, pageVars, exportTheme, importTheme, contrast, inkFor, torAccent, levelColors, effectStops, windowVars, windowSheet, builtinPagesSheet, linkColor, EFFECTS, PRESETS, DEFAULTS } from "../ui/painz/PainzTheme.sys.mjs";

// PainzSetup imports by its address inside the browser, so its one pure function is read out of the file.
import { readFileSync } from "node:fs";
const setupSource = readFileSync(new URL("../ui/painz/PainzSetup.sys.mjs", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const removeLaterScript = new Function(setupSource.match(/export (function removeLaterScript[\s\S]*?\n})\n/)[1] + "; return removeLaterScript;")();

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
t("tor log: not ready yet", () => assert.deepEqual(readTorLog("Bootstrapped 10% (conn)"), { ready: false, socksPort: null, percent: 10 }));
t("tor log: ready with a port", () => {
  const r = readTorLog("Opened Socks listener connection (ready) on 127.0.0.1:41253\nBootstrapped 100% (done): Done");
  assert.deepEqual(r, { ready: true, socksPort: 41253, percent: 100 });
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
  assert.ok(l.some(c => c.id === "tor.newid") && !commandList().some(c => c.id === "tor.newid") && commandList().some(c => c.id === "tor.tab"));
});
t("palette: every typed word must match, in any order", () => {
  const l = commandList();
  assert.ok(filterCommands(l, "tab new").some(c => c.id === "tab.new"));
  assert.ok(filterCommands(l, "erase").some(c => c.id === "burn"));
  assert.equal(filterCommands(l, "zzzz").length, 0);
  assert.equal(filterCommands(l, "  ").length, l.length);
});
t("workspaces: names are checked, Default comes first, the Tor container is hidden, built-in names are read", () => {
  assert.ok(validName("Work") && validName("Shopping 2") && !validName("") && !validName("<b>") && !validName("x".repeat(40)));
  const l = listFrom([{ userContextId: 5, name: "Work", color: "blue" }, { userContextId: 6, name: "Painz Tor", color: "purple" }]);
  assert.deepEqual(l.map(w => w.name), ["Default", "Work"]);
  // Firefox's built-in containers have no name field, only a translation id; the label comes from Firefox.
  const b = listFrom([{ userContextId: 1, l10nId: "user-context-personal", color: "blue" }], id => (id === 1 ? "Personal" : ""));
  assert.deepEqual(b.map(w => w.name), ["Default", "Personal"]);
  assert.ok(!b.some(w => w.name === undefined || w.name === "undefined"));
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

const FP = c => c.repeat(40);
const STATUS = [
  `5 BUILT $${FP("A")}~guardone,$${FP("B")}~middle,$${FP("C")}~exitone BUILD_FLAGS=NEED_CAPACITY PURPOSE=GENERAL SOCKS_USERNAME="example.org" SOCKS_PASSWORD="1:0" TIME_CREATED=2026-12-23T10:00:00`,
  `6 EXTENDED $${FP("D")}~x PURPOSE=GENERAL SOCKS_USERNAME="example.org"`,
  `7 BUILT $${FP("A")}~guardone,$${FP("E")}~m2,$${FP("F")}~exittwo PURPOSE=GENERAL SOCKS_USERNAME="other.net"`,
  `8 BUILT $${FP("A")}~guardone,$${FP("1")}~m3,$${FP("2")}~exit3 PURPOSE=GENERAL SOCKS_USERNAME="example.org"`,
  "250 OK",
].join("\n");
t("tor circuits: parsed with path, purpose and site", () => {
  const c = parseCircuitStatus(STATUS);
  assert.equal(c[0].path.length, 3);
  assert.deepEqual(c[0].path[2], { fp: FP("C"), nick: "exitone" });
  assert.equal(c[0].username, "example.org");
});
t("tor circuits: a site gets its newest built circuit, never another site's", () => {
  const c = circuitFor(parseCircuitStatus(STATUS), "example.org");
  assert.equal(c.id, "8");
  assert.equal(circuitFor(parseCircuitStatus(STATUS), "nobody.example"), null);
  for (const h of ["localhost", "a.localhost", "127.0.0.1", "127.9.9.9", "[::1]", "10.0.0.5", "192.168.1.1", "172.16.0.1", "172.31.9.9", "169.254.1.1", "0.0.0.0", "nas.local", "[fd00::1]", "[::ffff:7f00:1]"]) assert.ok(isLocalHost(h), h);
  for (const h of ["example.org", "10.example.org", "172.32.0.1", "8.8.8.8", "localhost.example.org", "fd.org", "[2606:4700::1]", ""]) assert.ok(!isLocalHost(h), h);
  const two = ["1:1", "1:0"].map((p, i) => ({ id: String(i), status: "BUILT", purpose: "GENERAL", username: "a.org", password: p, path: [{}] }));
  assert.equal(circuitFor(two, "a.org", "1:1").id, "0"); // the old circuit comes last in tor's list
});
t("tor circuits: a site's Conflux circuit counts (tor 0.4.8 joins two linked circuits for one connection)", () => {
  const conflux = [
    `9 BUILT $${FP("A")}~guardone,$${FP("B")}~middle,$${FP("C")}~exitone PURPOSE=GENERAL`,
    `10 BUILT $${FP("A")}~guardone,$${FP("3")}~m4,$${FP("C")}~exitone PURPOSE=CONFLUX_LINKED SOCKS_USERNAME="torproject.org"`,
    `11 BUILT $${FP("D")}~g2,$${FP("4")}~m5,$${FP("C")}~exitone PURPOSE=CONFLUX_LINKED SOCKS_USERNAME="torproject.org"`,
    `12 BUILT $${FP("D")}~g2,$${FP("5")}~m6,$${FP("6")}~e6 PURPOSE=HS_VANGUARDS SOCKS_USERNAME="torproject.org"`,
  ].join("\n");
  assert.equal(circuitFor(parseCircuitStatus(conflux), "torproject.org").id, "11");
});
t("updater: versions are read, with or without a v, and junk is refused", () => {
  assert.deepEqual(parseVersion("v0.1.0-beta.2"), { nums: [0, 1, 0], pre: ["beta", 2] });
  assert.equal(parseVersion("153.9.0esr"), null);
  assert.equal(parseVersion(""), null);
});
t("updater: version order follows semantic versioning", () => {
  const order = ["0.1.0-alpha", "0.1.0-beta.1", "0.1.0-beta.2", "0.1.0-beta.10", "0.1.0-rc.1", "0.1.0", "0.1.1", "0.2.0", "1.0.0"];
  for (let i = 0; i < order.length - 1; i++) {
    assert.equal(compareVersions(order[i + 1], order[i]), 1, `${order[i + 1]} > ${order[i]}`);
    assert.equal(compareVersions(order[i], order[i + 1]), -1, `${order[i]} < ${order[i + 1]}`);
  }
  assert.equal(compareVersions("v0.1.0", "0.1.0"), 0);
  assert.equal(compareVersions("junk", "0.0.1"), -1);
});
const REL = (tag, { pre = false, draft = false, win = true, app = true, sums = true } = {}) => ({
  tag_name: tag, prerelease: pre, draft, html_url: `https://github.com/p4inz-code/painz-browser/releases/tag/${tag}`, body: "notes",
  assets: [
    ...(win ? [{ name: `painz-Setup-${tag.slice(1)}.exe`, browser_download_url: `https://x/${tag}/setup.exe`, size: 100 }] : []),
    ...(win && sums ? [{ name: `painz-Setup-${tag.slice(1)}.exe.sha256`, browser_download_url: `https://x/${tag}/setup.exe.sha256`, size: 1 }] : []),
    ...(app ? [{ name: `painz-browser-${tag.slice(1)}-linux-x86_64.AppImage`, browser_download_url: `https://x/${tag}/a.AppImage`, size: 90 }] : []),
    ...(app && sums ? [{ name: `painz-browser-${tag.slice(1)}-linux-x86_64.AppImage.sha256`, browser_download_url: `https://x/${tag}/a.sha256`, size: 1 }] : []),
  ],
});
t("updater: picks the newest newer release, never a draft, never an older one", () => {
  const list = [REL("v0.1.0-beta.3", { draft: true }), REL("v0.1.0-beta.2", { pre: true }), REL("v0.1.0-beta.1", { pre: true }), REL("v0.0.9")];
  const u = pickUpdate(list, "0.1.0-beta.1", { platform: "win", channel: "beta" });
  assert.equal(u.version, "0.1.0-beta.2");
  assert.equal(u.asset.url, "https://x/v0.1.0-beta.2/setup.exe");
  assert.equal(u.asset.sumUrl, "https://x/v0.1.0-beta.2/setup.exe.sha256");
  assert.equal(pickUpdate(list, "0.1.0-beta.2", { platform: "win", channel: "beta" }), null);
});
t("updater: a stable build ignores betas, a beta build sees the stable release that follows it", () => {
  const list = [REL("v0.2.0-beta.1", { pre: true }), REL("v0.1.0")];
  assert.equal(pickUpdate(list, "0.1.0", { platform: "win", channel: "stable" }), null);
  assert.equal(pickUpdate(list, "0.1.0-beta.4", { platform: "win", channel: "beta" }).version, "0.2.0-beta.1");
  assert.equal(pickUpdate([REL("v0.1.0")], "0.1.0-beta.4", { platform: "win", channel: "stable" }).version, "0.1.0");
});
t("updater: an installer without its checksum file is never offered as a download", () => {
  assert.equal(assetFor(REL("v0.2.0", { sums: false }), "win"), null);
  assert.equal(assetFor(REL("v0.2.0", { win: false }), "win"), null);
  assert.equal(assetFor(REL("v0.2.0"), "appimage").name, "painz-browser-0.2.0-linux-x86_64.AppImage");
  assert.equal(assetFor(REL("v0.2.0"), "none"), null);
  const u = pickUpdate([REL("v0.2.0", { sums: false })], "0.1.0", { platform: "win" });
  assert.equal(u.version, "0.2.0");
  assert.equal(u.asset, null);
});
t("updater: the published hash is read for the right file only", () => {
  const h = "a".repeat(64), g = "B".repeat(64);
  assert.equal(parseSha256(`${h}  painz-Setup-0.2.0.exe\n`, "painz-Setup-0.2.0.exe"), h);
  assert.equal(parseSha256(`${g} *painz-Setup-0.2.0.exe`, "painz-Setup-0.2.0.exe"), "b".repeat(64));
  assert.equal(parseSha256(`${h}  other.exe`, "painz-Setup-0.2.0.exe"), null);
  assert.equal(parseSha256(h, "anything"), h);
  assert.equal(parseSha256("not a hash", "x"), null);
});
t("updater: the daily check waits for first run, respects the switch and runs once a day", () => {
  const now = 10 * DAY_MS;
  assert.equal(checkDue({ auto: true, firstRunDone: false, lastCheck: 0, now }), false);
  assert.equal(checkDue({ auto: false, firstRunDone: true, lastCheck: 0, now }), false);
  assert.equal(checkDue({ auto: true, firstRunDone: true, lastCheck: 0, now }), true);
  assert.equal(checkDue({ auto: true, firstRunDone: true, lastCheck: now - DAY_MS + 1, now }), false);
  assert.equal(checkDue({ auto: true, firstRunDone: true, lastCheck: now - DAY_MS, now }), true);
  assert.equal(checkDue({ auto: true, firstRunDone: true, lastCheck: now + 5000, now }), true);
});
t("Tor window accent: cyan on dark, teal on light, its own in high contrast, and readable on every palette", () => {
  assert.equal(torAccent(resolve({ preset: "painz" })).accent, "#4de1ff");
  assert.equal(torAccent(resolve({ preset: "paper" })).accent, "#05607a");
  assert.equal(torAccent(resolve({ preset: "contrast" })).accent, "#7df0ff");
  for (const k of Object.keys(PRESETS)) {
    const r = resolve({ preset: k }), t = torAccent(r);
    for (const bg of [r.pal.bg, r.pal.surface, r.pal.surface2]) {
      assert.ok(contrast(t.accent, bg) >= 3, `${k}: Tor accent on ${bg} is ${contrast(t.accent, bg).toFixed(2)}:1`);
    }
    assert.ok(contrast(t.ink, t.accent) >= 4.5, `${k}: text on the Tor accent`);
  }
  assert.ok(buildCss({ preset: "painz" }).includes("--painz-tor-accent:#4de1ff"));
});
t("theme: every palette with every effect keeps text readable and every level badge visible", () => {
  assert.deepEqual(EFFECTS, ["flat", "gradient", "shine", "metal"]);
  assert.equal(sanitize({ effect: "chrome" }).effect, "gradient");
  assert.equal(sanitize({ preset: "contrast" }).effect, "flat");
  for (const preset of Object.keys(PRESETS)) {
    for (const effect of EFFECTS) {
      const bad = checks({ preset, effect }).filter(c => (c.name.includes("effect") || c.name.includes("badge")) && !c.ok);
      assert.deepEqual(bad, [], `${preset} with ${effect}: ${bad.map(b => b.name + " " + b.ratio).join(", ")}`);
    }
  }
  assert.ok(buildCss({ preset: "painz", effect: "metal" }).includes("linear-gradient(180deg"));
  assert.ok(!buildCss({ preset: "painz", effect: "flat" }).includes("linear-gradient(180deg"));
});
t("theme: every effect can be seen on every palette, light ones included", () => {
  for (const preset of Object.keys(PRESETS)) {
    for (const effect of EFFECTS.filter(e => e !== "flat")) {
      const stops = effectStops(effect, resolve({ preset, effect }));
      const most = Math.max(...stops.flatMap(a => stops.map(b => contrast(a, b))));
      assert.ok(most >= 1.2, `${preset} with ${effect}: the strongest step is only ${most.toFixed(2)}:1`);
    }
  }
});
t("theme: the address bar list is readable on every palette", () => {
  for (const preset of Object.keys(PRESETS)) {
    const r = resolve({ preset });
    for (const bg of [r.pal.surface2, r.pal.surface3]) {
      assert.ok(contrast(r.pal.text, bg) >= 4.5, `${preset}: titles on ${bg}`);
      assert.ok(contrast(linkColor(r), bg) >= 4.5, `${preset}: links on ${bg}`);
    }
  }
});
t("theme: a change of palette, accent or effect changes values only, never the style sheet", () => {
  const sheet = windowSheet({ preset: "painz" });
  for (const preset of Object.keys(PRESETS).filter(k => (PRESETS[k].cut > 0) === (PRESETS.painz.cut > 0))) {
    for (const effect of EFFECTS) {
      assert.equal(windowSheet({ preset, effect, accent: "#ff7ac6" }), sheet, `${preset} with ${effect}`);
    }
  }
  assert.notDeepEqual(windowVars({ preset: "painz" }), windowVars({ preset: "paper" }));
  assert.ok(![...sheet.matchAll(/var\((--painz-[a-z0-9-]+)\)/g)].some(m => !(m[1] in windowVars({}))), "a rule reads a value nobody sets");
});
t("theme: high contrast comes in light and dark", () => {
  assert.equal(PRESETS.contrast.scheme, "dark");
  assert.equal(PRESETS.contrastlight.scheme, "light");
  assert.equal(PRESETS.contrastlight.text, "#000000");
  assert.ok(checks({ preset: "contrastlight" }).every(c => c.ok), JSON.stringify(checks({ preset: "contrastlight" }).filter(c => !c.ok)));
});
t("tor control: relay address, country and port are read", () => {
  assert.equal(relayAddress("r nick AAAA BBBB 2026-12-23 10:00:00 203.0.113.9 9001 0\ns Fast Guard"), "203.0.113.9");
  assert.equal(countryCode("250-ip-to-country/203.0.113.9=de"), "de");
  assert.equal(countryCode("250-ip-to-country/203.0.113.9=??"), "");
  assert.equal(controlPortFrom("PORT=127.0.0.1:41254\n"), 41254);
  assert.equal(controlPortFrom("PORT=10.0.0.1:41254"), null);
});
t("tor control: replies are split whole, a partial one waits", () => {
  const r = splitReplies("250 OK\r\n250+circuit-status=\r\n5 BUILT x\r\n.\r\n250 OK\r\n250-ip-to");
  assert.equal(r.replies.length, 2);
  assert.deepEqual(r.replies[1].lines, ["250+circuit-status=", "5 BUILT x", "250 OK"]);
  assert.equal(r.rest, "250-ip-to");
});
t("tor isolation: each site and each new circuit get different SOCKS credentials", () => {
  const a = socksAuth("a.org", "id1", 0), b = socksAuth("b.org", "id1", 0), a2 = socksAuth("a.org", "id1", 1), a3 = socksAuth("a.org", "id2", 0);
  assert.notDeepEqual(a, b); assert.notDeepEqual(a, a2); assert.notDeepEqual(a, a3);
  assert.equal(socksAuth("", "id1", 0).user, "painz-other");
});
t("torrc: the control port is local, needs the cookie, and is off without its files", () => {
  const on = makeTorrc({ dataDir: "/d", logFile: "/d/l", controlPortFile: "/d/cp", cookieFile: "/d/ck" });
  assert.ok(on.includes("ControlPort auto") && on.includes("CookieAuthentication 1") && on.includes("CookieAuthFile /d/ck") && on.includes("ControlPortWriteToFile /d/cp"));
  assert.ok(makeTorrc({ dataDir: "/d", logFile: "/d/l" }).includes("ControlPort 0"));
});
t("theme: Firefox's own pages get the palette, and a site's own about:blank does not", () => {
  for (const k of Object.keys(PRESETS)) {
    const css = builtinPagesSheet({ preset: k });
    assert.ok(css.includes(`--background-color-canvas:${resolve({ preset: k }).pal.bg} !important`), k);
    assert.ok(!/undefined|NaN/.test(css), k);
  }
  const re = new RegExp("^" + builtinPagesSheet({}).match(/regexp\("([^"]+)"\)/)[1] + "$");
  assert.ok(re.test("about:preferences") && re.test("about:neterror?e=x") && !re.test("about:blank") && !re.test("about:srcdoc") && !re.test("https://a.test/"));
});
t("torrc: tor stops when the Painz that started it is gone", () => {
  assert.ok(makeTorrc({ dataDir: "/d", logFile: "/d/l", ownerPid: 4242 }).includes("__OwningControllerProcess 4242\n"));
  assert.ok(!makeTorrc({ dataDir: "/d", logFile: "/d/l" }).includes("OwningController"));
});
t("setup: the remove-later helper waits for one process and names only its own folders", () => {
  const s = removeLaterScript(4242, ["C:\\Users\\A B\\Programs\\Painz", "C:\\100%\\Painz"]);
  assert.ok(s.includes('"PID eq 4242"') && s.includes('rmdir /s /q "C:\\Users\\A B\\Programs\\Painz"'));
  assert.ok(s.includes('rmdir /s /q "C:\\100%%\\Painz"'), "a percent sign in a folder name is doubled");
  assert.equal(s.match(/rmdir/g).length, 4);
  assert.ok(s.split("\n").every(l => l === "" || l.endsWith("\r")), "cmd needs Windows line ends");
});
console.log(`${n} tests passed`);
