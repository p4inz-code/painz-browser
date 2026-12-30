// Automated accessibility audit of the Painz pages (milestone 4.9, the part a machine can do).
// It serves the prototype and the browser's own pages (with a stand-in for the browser's privileged objects) from a
// local server, opens each in headless Chrome, runs axe-core with the WCAG 2.2 A and AA rules, and writes a report.
//
// It cannot replace a person with NVDA or Narrator. design/TESTING.md has that script. This finds the mechanical faults:
// missing names, bad roles, contrast, focus order traps. A page with a serious or critical fault fails the run.
//
// Usage: node run.mjs <site-root> <report.md>     (site-root is design/prototype, with _live built by the preview script and _site by make-site.py)

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import puppeteer from "puppeteer-core";

const require = createRequire(import.meta.url);
const axeSource = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const root = path.resolve(process.argv[2]);
const reportPath = process.argv[3];

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/painz-browser\//, "/_site/")); // the published address, which 404.html uses
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(p).pipe(res);
}).listen(0);
await new Promise(r => server.once("listening", r));
const base = `http://127.0.0.1:${server.address().port}`;

const PAGES = [
  ["prototype: browser", "index.html"], ["brand sheet", "brand.html"],
  ["start page", "_live/start.html"], ["Burn", "_live/burn.html"], ["protection panel", "_live/shield.html"],
  ["Painz settings", "_live/settings.html"], ["command palette", "_live/palette.html"], ["workspaces", "_live/workspaces.html"],
  ...["index", "features", "download", "verify", "privacy", "help", "releases", "404"].map(p => ["website: " + p, `_site/${p}.html`]),
];
const chrome = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox", "--disable-gpu"] });
const lines = ["# Accessibility audit (automated)", "", "axe-core 4.10.2, rules tagged WCAG 2.0, 2.1 and 2.2 A and AA, headless Chrome. This does not replace a screen reader pass.", ""];
let bad = 0;
for (const theme of ["dark", "light"]) {
  for (const [name, file] of PAGES) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });
    const errs = [];
    page.on("pageerror", e => errs.push(String(e).slice(0, 120)));
    try {
      await page.evaluateOnNewDocument(t => { try { localStorage.setItem("painz-site-theme", t); localStorage.setItem("pref:painz.theme.json", JSON.stringify({ preset: t === "light" ? "paper" : "painz" })); } catch (e) {} }, theme);
      await page.goto(`${base}/${file}`, { waitUntil: "networkidle0", timeout: 30000 });
      if (file === "index.html" && theme === "light") {
        await page.evaluate(() => window.postMessage({ painz: "preset", id: "paper" }, location.origin));
      }
      await new Promise(r => setTimeout(r, 400));
      await page.evaluate(axeSource);
      const res = await page.evaluate(async () => await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } }));
      const serious = res.violations.filter(v => v.impact === "serious" || v.impact === "critical");
      lines.push(`## ${name} (${theme}): ${serious.length ? "FAILED" : "passed"}`);
      lines.push(`${res.passes.length} rules passed, ${res.violations.length} violation(s), ${serious.length} serious or critical, ${res.incomplete.length} need a person to check.`);
      for (const v of res.violations) {
        lines.push(`- ${v.impact}: ${v.id}, ${v.help} (${v.nodes.length} element${v.nodes.length === 1 ? "" : "s"}) e.g. ${v.nodes[0].target.join(" ").slice(0, 90)}`);
      }
      if (errs.length) lines.push(`- script errors on this page: ${errs.join("; ")}`);
      lines.push("");
      if (serious.length) bad++;
    } catch (e) {
      lines.push(`## ${name} (${theme}): COULD NOT RUN`, String(e).slice(0, 200), "");
      bad++;
    }
    await page.close();
  }
}
lines.push(bad ? `${bad} page run(s) failed.` : "No serious or critical faults found by the automated rules.");
fs.writeFileSync(reportPath, lines.join("\n") + "\n");
console.log(lines.join("\n"));
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
