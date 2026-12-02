import { COMPONENTS } from "@tickertape/core";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { appLink, assembleArtifact, checkArtifact, siteBase } from "../../kit/deploy/src/index";
import { REPO_ROOT, buildSite, type BuiltSite } from "./helpers/build-site";
import { classifyLink, readLinks } from "./helpers/page-facts";

// Feature: polish, Properties 7 and 8: the gallery lists every piece in both looks, and it is in the build and the artifact.
// Validates: Requirements 6.1, 6.2, 6.4, 6.6, 7.1, 7.2, 7.4
const ENV = { TICKERTAPE_COMMIT: "0123456789abcdef0123456789abcdef01234567", TICKERTAPE_COMMIT_DATE: "2026-12-02" };
let built: BuiltSite;
let home: string;
let page: string;

beforeAll(async () => {
  built = await buildSite({ withApps: true, env: ENV });
  home = built.files.get("index.html")!.toString("utf8");
  page = built.files.get("gallery/index.html")!.toString("utf8");
}, 120_000);

afterAll(async () => {
  await built?.remove();
}, 30_000);

describe("the gallery in the build", () => {
  test("Property 7: every piece of COMPONENTS has its name and one canvas in each look, with a text name", () => {
    expect(COMPONENTS.length).toBeGreaterThan(0);
    for (const { name } of COMPONENTS) {
      expect(page, name).toContain(`<h2>${name}</h2>`);
      for (const [look, label] of [["everyday", "everyday look"], ["halloween", "Halloween look"]] as const) {
        const canvas = new RegExp(`<canvas[^>]*data-piece="${name}"[^>]*data-look="${look}"[^>]*>`).exec(page);
        expect(canvas, `${name} ${look}`).not.toBeNull();
        expect(canvas![0]).toContain('role="img"');
        expect(canvas![0]).toContain(`aria-label="${name}, ${label}"`);
      }
    }
    expect((page.match(/<canvas\b/g) ?? []).length).toBe(COMPONENTS.length * 2);
  });

  test("Property 8: the page has a version, the home page links to it, it links back, and every link goes somewhere", () => {
    expect(page).toContain("data-build-version");
    expect(page).not.toContain("%BUILD_VERSION%");
    expect(readLinks(home)).toContain(`${siteBase()}gallery/`);
    expect(readLinks(page)).toContain(siteBase());
    const ctx = {
      base: siteBase(),
      files: new Set(built.files.keys()),
      apps: built.apps,
      appAddresses: { stories: appLink("stories"), paper: appLink("paper") },
      repoRoot: REPO_ROOT,
      html: page,
    };
    const defects = readLinks(page).flatMap((value) => {
      const result = classifyLink(value, ctx);
      return "defect" in result ? [`${value}: ${result.defect}`] : [];
    });
    expect(defects).toEqual([]);
  });

  test("Property 8: the assembled artifact holds the page and has no defect", () => {
    const site: Record<string, string | Uint8Array> = {};
    for (const [path, content] of built.files) site[path] = /\.(html|js|css|json)$/.test(path) ? content.toString("utf8") : new Uint8Array(content);
    const assembled = assembleArtifact({ site, stories: null, paper: null }, { commit: ENV.TICKERTAPE_COMMIT, date: ENV.TICKERTAPE_COMMIT_DATE });
    if (!assembled.ok) throw new Error(assembled.message);
    expect(Object.keys(assembled.files)).toContain("gallery/index.html");
    expect(checkArtifact(assembled.files)).toEqual([]);
  });
});
