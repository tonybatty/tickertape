import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildArtifact } from "../src/build-artifact.js";
import { BASE, PAGES, SITE, WIDTHS, axeCounts, checkLinks, previewTags } from "../src/page-checks.js";
import { servePages } from "../src/pages-server.js";

// Feature: a11y-speed-previews. The pages are built as the publish workflow builds them and served under /tickertape/.

let scratch: string;
let root: string;
let server: { origin: string; close(): Promise<void> };
let browser: Browser;

beforeAll(async () => {
  scratch = mkdtempSync(join(tmpdir(), "a11y-test-"));
  root = await buildArtifact(scratch);
  server = await servePages(root, BASE);
  browser = await chromium.launch({ headless: true });
}, 240_000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
  if (scratch) rmSync(scratch, { recursive: true, force: true });
});

// Feature: a11y-speed-previews, Property 1: No serious or critical axe violation
describe("Property 1: no serious or critical axe violation (Requirements 1.1 to 1.3)", () => {
  for (const page of PAGES) {
    for (const size of WIDTHS) {
      it(`${page.name} at ${size.width}`, async () => {
        const counts = await axeCounts(browser, server.origin, page.path, size);
        expect(counts.ids.filter((id) => /^(serious|critical):/.test(id))).toEqual([]);
      }, 60_000);
    }
  }
});

// Feature: a11y-speed-previews, Property 2: No broken relative link
describe("Property 2: no broken relative link (Requirement 2.1)", () => {
  for (const page of PAGES) {
    it(page.name, () => {
      expect(checkLinks(root, page.file).broken).toEqual([]);
    });
  }
});

// Feature: a11y-speed-previews, Property 3: Every page has its preview
describe("Property 3: every page has its preview (Requirements 4.1 to 4.3)", () => {
  for (const page of PAGES) {
    it(page.name, () => {
      const tags = previewTags(readFileSync(join(root, page.file), "utf8"));
      for (const [key, value] of Object.entries(tags)) expect(value, key).not.toBe("");
      expect(tags.ogUrl).toBe(`${SITE}${page.path.slice(BASE.length)}`);
      expect(tags.twitterCard).toBe("summary_large_image");
      expect(tags.ogImage.startsWith(`${SITE}previews/`)).toBe(true);
      const file = join(root, "previews", tags.ogImage.slice(`${SITE}previews/`.length));
      expect(existsSync(file)).toBe(true);
      const png = readFileSync(file);
      expect(png.subarray(1, 4).toString()).toBe("PNG");
      expect(png.readUInt32BE(16)).toBeGreaterThanOrEqual(1200);
      expect(png.readUInt32BE(20)).toBeGreaterThanOrEqual(630);
    });
  }
});
