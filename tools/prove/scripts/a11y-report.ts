// Prints axe counts, first-load numbers, links and preview tags for the five pages, as JSON.
// Run from the repo root, with the pages built: node --import ./kit/core/scripts/register.mjs tools/prove/scripts/a11y-report.ts <pages folder>
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { BASE, PAGES, WIDTHS, axeCounts, checkLinks, loadNumbers, previewTags } from "../src/page-checks.js";
import { servePages } from "../src/pages-server.js";

const root = resolve(process.argv[2] ?? "");
const server = await servePages(root, BASE);
const browser = await chromium.launch({ headless: true });
const out: Record<string, unknown> = {};
for (const p of PAGES) {
  const row: Record<string, unknown> = {};
  for (const s of WIDTHS) {
    row[`axe${s.width}`] = await axeCounts(browser, server.origin, p.path, s);
    row[`load${s.width}`] = await loadNumbers(browser, server.origin, p.path, s);
  }
  row["links"] = checkLinks(root, p.file);
  row["preview"] = previewTags(readFileSync(join(root, p.file), "utf8"));
  out[p.name] = row;
}
await browser.close();
await server.close();
console.log(JSON.stringify(out, null, 1));
