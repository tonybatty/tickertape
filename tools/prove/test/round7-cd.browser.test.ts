import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildArtifact } from "../src/build-artifact.js";
import { excursions, playwrightFfmpeg, recordWalk } from "../src/flash.js";
import { servePages } from "../src/pages-server.js";
import { pops, samplePage } from "../src/pop.js";

// Features: no-flash (property 5) and font-loading (property 6). The pages are built as the publish workflow builds them,
// served under /tickertape/ and driven in Chromium with the cache off. Chromium only.

const BASE = "/tickertape/";
const PAGES = [
  { name: "site", path: BASE },
  { name: "stories", path: `${BASE}stories/` },
  { name: "paper", path: `${BASE}paper/` },
] as const;
/** Grey levels of slack for video compression noise. */
const SLACK = 8;

let scratch: string;
let server: { origin: string; close(): Promise<void> };
let browser: Browser;
const ffmpeg = playwrightFfmpeg();

beforeAll(async () => {
  scratch = mkdtempSync(join(tmpdir(), "round7-cd-test-"));
  server = await servePages(await buildArtifact(scratch), BASE);
  browser = await chromium.launch({ headless: true });
}, 240_000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
  if (scratch) rmSync(scratch, { recursive: true, force: true });
});

describe("Property 5 (no-flash): no frame leaves the two pages it moves between", () => {
  for (const look of ["light", "dark"] as const) {
    it(`site, Story dispenser, Morning Paper and back in the ${look} look, cache off (Requirements 1, 3)`, async () => {
      expect(ffmpeg, "Playwright's ffmpeg").toBeDefined();
      const walk = await recordWalk(browser, server.origin, BASE, look, ffmpeg!);
      expect(walk.frames.length).toBeGreaterThan(100);
      const found = excursions(walk);
      expect(found).toHaveLength(3);
      for (const e of found) expect(e.overshoot, `move to ${e.move}: grey ${e.from.toFixed(0)} to ${e.to.toFixed(0)}, worst frame at ${e.worstMs} ms`).toBeLessThanOrEqual(SLACK);
      if (look === "dark") {
        // The dark pages really are dark, so the check has something to catch.
        expect(Math.min(...found.map((e) => e.to))).toBeLessThan(60);
      }
    }, 120_000);
  }

  it("with reduced motion the walk still shows no flash", async () => {
    const walk = await recordWalk(browser, server.origin, BASE, "dark", ffmpeg!, true);
    for (const e of excursions(walk)) expect(e.overshoot, `move to ${e.move}`).toBeLessThanOrEqual(SLACK);
  }, 120_000);
});

describe("Property 6 (font-loading): nothing pops on first load", () => {
  for (const page of PAGES) {
    for (const size of [{ n: "1920", width: 1920, height: 1080 }, { n: "390", width: 390, height: 844 }]) {
      it(`${page.name} at ${size.n}: no text node changes size or face after it first shows, cache off (Requirement 6.1)`, async () => {
        const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, serviceWorkers: "block" });
        try {
          const p = await context.newPage();
          const cdp = await context.newCDPSession(p);
          await cdp.send("Network.enable");
          await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
          const frames = await samplePage(p, server.origin + page.path);
          expect(frames.flat().length, "some text was sampled").toBeGreaterThan(5);
          expect(pops(frames).map((x) => `${x.what}: "${x.text.slice(0, 30)}" ${x.detail}`)).toEqual([]);
        } finally {
          await context.close();
        }
      }, 60_000);
    }
  }
});
