// Tests for the website's own rules: the SHA-256 of the hash checker and the list of public releases.
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import "../site/sha256.js";
import "../site/releases.js";
const { Sha256, PainzReleases: R } = globalThis;
let n = 0; const t = (name, f) => { f(); n++; console.log("ok", name); };
t("sha256: the published test vectors", () => {
  const enc = new TextEncoder();
  assert.equal(new Sha256().hex(), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  assert.equal(new Sha256().update(enc.encode("abc")).hex(), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});
t("sha256: the same answer as Node for every length around a block, and in uneven pieces", () => {
  for (let len = 0; len < 300; len++) { const b = randomBytes(len); assert.equal(new Sha256().update(b).hex(), createHash("sha256").update(b).digest("hex")); }
  const big = randomBytes(9_000_001), s = new Sha256();
  for (let i = 0, step = 1; i < big.length; i += step, step = step * 3 % 700_001 + 1) s.update(big.subarray(i, i + step));
  assert.equal(s.hex(), createHash("sha256").update(big).digest("hex"));
});
const sha = c => c.repeat(64), asset = (name, c) => ({ name, size: 5e6, digest: "sha256:" + sha(c), browser_download_url: "https://example.org/" + name });
const list = [
  { tag_name: "v0.1.0-beta.3", draft: true, published_at: null, assets: [asset("painz-Setup-0.1.0-beta.3.exe", "d")] },
  { tag_name: "v0.1.0-beta.1", prerelease: true, published_at: "2026-12-30T10:00:00Z", html_url: "n1", assets: [asset("painz-Setup-0.1.0-beta.1.exe", "a")] },
  { tag_name: "v0.1.0-beta.2", prerelease: true, published_at: "2027-01-04T10:00:00Z", html_url: "n2", assets: [asset("painz-Setup-0.1.0-beta.2.exe", "b"), asset("painz-Setup-0.1.0-beta.2.exe.sha256", "c"), asset("painz-browser-0.1.0-beta.2-linux-x86_64.AppImage", "e"), { ...asset("painz-browser-153.9.0esr-win-x86_64.zip", "f"), digest: null }] },
];
t("releases: drafts, checksum files and files without a checksum never reach the site", () => {
  const r = R.publicReleases(list);
  assert.deepEqual(r.map(x => x.version), ["0.1.0-beta.2", "0.1.0-beta.1"]);
  assert.deepEqual(r[0].files.map(f => f.kind), ["win-setup", "linux-appimage"]);
  assert.deepEqual(R.publicReleases([]), []);
});
t("hash check: a published file is found in any version, a draft's file and a stranger are not", () => {
  const r = R.publicReleases(list);
  assert.equal(R.findHash(r, sha("B")).latest, true);
  assert.equal(R.findHash(r, sha("a")).latest, false);
  assert.equal(R.findHash(r, sha("d")).ok, false);
});
t("hash check: reads a bare hash, a sha256sum line and PowerShell's output, and nothing else", () => {
  for (const s of [sha("a"), sha("A"), sha("a") + "  painz.exe", `SHA256  ${sha("A")}  C:\\x`]) assert.equal(R.readHash(s), sha("a"));
  for (const s of ["", "abc", "a".repeat(63), "a".repeat(65)]) assert.equal(R.readHash(s), null);
});
t("system: the right file is offered, and phones and Macs are told the truth", () => {
  assert.equal(R.osOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), "windows");
  assert.equal(R.osOf("Mozilla/5.0 (Linux; Android 15) Mobile"), "phone");
  assert.equal(R.osOf("Mozilla/5.0 (X11; Linux x86_64)"), "linux");
  assert.equal(R.osOf("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"), "phone");
  assert.equal(R.osOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"), "mac");
});
console.log(n + " tests passed");
