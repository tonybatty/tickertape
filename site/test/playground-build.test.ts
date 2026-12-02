import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { appLink, assembleArtifact, checkArtifact, siteBase } from "../../kit/deploy/src/index";
import { REPO_ROOT, buildSite, type BuiltSite } from "./helpers/build-site";
import { classifyLink, readLinks } from "./helpers/page-facts";

// Feature: playground, Property 6: the page is in the build, links both ways, and the assembled artifact is sound.
// Validates: Requirements 1.1, 1.2, 1.3
const ENV = { TICKERTAPE_COMMIT: "0123456789abcdef0123456789abcdef01234567", TICKERTAPE_COMMIT_DATE: "2026-12-02" };
let built: BuiltSite;
let home: string;
let page: string;

beforeAll(async () => {
  built = await buildSite({ withApps: true, env: ENV });
  home = built.files.get("index.html")!.toString("utf8");
  page = built.files.get("playground/index.html")!.toString("utf8");
}, 120_000);

afterAll(async () => {
  await built?.remove();
}, 30_000);

describe("the playground in the build", () => {
  test("Property 6: The page is in the build and the artifact, it is its own file, with a version, and the home page and it link to each other", () => {
    expect(page).toContain("data-build-version");
    expect(page).not.toContain("%BUILD_VERSION%");
    expect(readLinks(home)).toContain(`${siteBase()}playground/`);
    expect(readLinks(page)).toContain(siteBase());
  });

  test("Property 6: The page is in the build and the artifact, every link on the playground page goes somewhere", () => {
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

  test("Property 6: The page is in the build and the artifact, the assembled artifact holds the page and has no defect", () => {
    const site: Record<string, string | Uint8Array> = {};
    for (const [path, content] of built.files) site[path] = /\.(html|js|css|json)$/.test(path) ? content.toString("utf8") : new Uint8Array(content);
    const assembled = assembleArtifact({ site, stories: null, paper: null }, { commit: ENV.TICKERTAPE_COMMIT, date: ENV.TICKERTAPE_COMMIT_DATE });
    if (!assembled.ok) throw new Error(assembled.message);
    expect(Object.keys(assembled.files)).toContain("playground/index.html");
    expect(checkArtifact(assembled.files)).toEqual([]);
  });
});
