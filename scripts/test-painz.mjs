// Unit tests for the parts of ui/painz that do not need the browser. Run: node scripts/test-painz.mjs
import assert from "node:assert/strict";
import { levelOf, withLevel, parseList, LEVELS } from "../ui/painz/PainzShield.sys.mjs";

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
console.log(`${n} tests passed`);
