import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildArtifact } from "../src/build-artifact.js";
import { BASE, PAGES, previewTags } from "../src/page-checks.js";
import { servePages } from "../src/pages-server.js";

// Feature: readme-hero-and-titles, Properties 2 and 6. The pages are built as the publish workflow builds them and served under /tickertape/.

let scratch: string;
let root: string;
let server: { origin: string; close(): Promise<void> };

beforeAll(async () => {
  scratch = mkdtempSync(join(tmpdir(), "titles-test-"));
  root = await buildArtifact(scratch);
  server = await servePages(root, BASE);
}, 240_000);

afterAll(async () => {
  await server?.close();
  if (scratch) rmSync(scratch, { recursive: true, force: true });
});

// Feature: readme-hero-and-titles, Property 2: the app titles say Tickertape. Validates: Requirement 2.1 and 2.2
describe("Property 2: the app titles end with Tickertape", () => {
  const WANT = [
    { file: "stories/index.html", title: "Story dispenser · Tickertape" },
    { file: "paper/index.html", title: "The Morning Paper · Tickertape" },
  ];
  for (const { file, title } of WANT) {
    it(`${file}: the tab title and the link preview titles`, () => {
      const tags = previewTags(readFileSync(join(root, file), "utf8"));
      expect(tags.title).toBe(title);
      expect(tags.ogTitle).toBe(title);
    });
  }
});

// Feature: readme-hero-and-titles, Property 6: every page has an icon link and the icon is served. Validates: Requirement 6.1
describe("Property 6: no 404 for the icon", () => {
  for (const page of PAGES) {
    it(`${page.name}: the icon link is served`, async () => {
      const html = readFileSync(join(root, page.file), "utf8");
      const href = /<link rel="icon" href="([^"]+)"/.exec(html)?.[1];
      expect(href, "icon link").toBeDefined();
      const response = await fetch(new URL(href!, server.origin + page.path));
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("image/png");
    });
  }
});
