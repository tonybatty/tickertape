import { appBase, siteLink } from "@tickertape/deploy";
import { loadStories } from "@tickertape/story-library";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp, type BuiltApp } from "./helpers/build.js";
import { needleOf } from "./helpers/needle.js";

// Properties 23 and 24 (built part). Validates: Requirements 1.4, 1.5, 1.6, 13.1, 13.2, 13.3, 14.2, 14.3, 14.6, 17.6
function allText(dir: string): string {
  let out = "";
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out += allText(full);
    else if (!name.endsWith(".png")) out += readFileSync(full, "utf8");
  }
  return out;
}

const COMMIT = "3f9a2c1" + "0".repeat(33);

let local: BuiltApp;
let release: BuiltApp;

beforeAll(async () => {
  local = await buildApp({});
  // A deployed build has a commit, so only this one shows the stamp.
  release = await buildApp({ TICKERTAPE_RELEASE: "1", TICKERTAPE_COMMIT: COMMIT, TICKERTAPE_COMMIT_DATE: "2026-12-03" });
}, 120_000);

afterAll(async () => {
  await local?.remove();
  await release?.remove();
});

describe("the built app", () => {
  it("has a stamped page, a worker, a manifest and icons", () => {
    const html = readFileSync(join(local.outDir, "index.html"), "utf8");
    expect(html).not.toContain("%BUILD_VERSION%");
    const version = /<[^>]*data-build-version[^>]*>([^<]*)</.exec(html);
    // A local build has no commit and says nothing. "Build local" is a builder's note.
    expect(version?.[1]).toBe("");
    const deployed = /<[^>]*data-build-version[^>]*>([^<]*)</.exec(readFileSync(join(release.outDir, "index.html"), "utf8"));
    expect(deployed?.[1]).toBe("Build 3f9a2c1, 3 December 2026");
    for (const file of ["sw.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"]) {
      expect(existsSync(join(local.outDir, file)), file).toBe(true);
    }
    const base = appBase("stories");
    const manifest = JSON.parse(readFileSync(join(local.outDir, "manifest.webmanifest"), "utf8"));
    expect([manifest.id, manifest.start_url, manifest.scope]).toEqual([base, base, base]);
    expect(manifest.name).toBe("Story dispenser");
    expect(manifest.short_name).toBe("Stories");
    expect(manifest.icons.map((i: { sizes: string; src: string }) => [i.sizes, i.src.startsWith(base)])).toEqual([
      ["192x192", true],
      ["512x512", true],
    ]);
    const worker = readFileSync(join(local.outDir, "sw.js"), "utf8");
    expect(worker).toContain('"app":"stories"');
    expect(worker).not.toMatch(/paper-/);
    expect(html).toMatch(new RegExp(`<a class="tt-brand" href="${siteLink()}">Tickertape</a>`));
    expect(html).not.toContain("Back to Tickertape");
  });

  it("Property 24: points to no other site", () => {
    const html = readFileSync(join(local.outDir, "index.html"), "utf8");
    expect(html).not.toMatch(/(?:src|href)="(?:https?:)?\/\//);
    const text = allText(local.outDir);
    expect(text).not.toMatch(/url\(\s*["']?(?:https?:)?\/\//);
    expect(text).not.toMatch(/\b(?:src|href)\s*[:=]\s*["']https?:/);
  });

  it("Property 23: a release holds no unreviewed text, and a local build holds every story", () => {
    const stories = loadStories({ release: false });
    const awaiting = stories.filter((s) => s.status === "awaiting-review");
    expect(awaiting.length, "No story is awaiting review, so this test would prove nothing.").toBeGreaterThan(0);
    const needles = new Map(stories.map((s) => [s.id, needleOf(s.text)]));
    for (const [id, needle] of needles) expect(needle, `${id} has no run of 30 plain characters to look for`).not.toBeNull();
    const localText = allText(local.outDir);
    for (const [id, needle] of needles) expect(localText.includes(needle!), `${id} is missing from the local build`).toBe(true);
    const releaseText = allText(release.outDir);
    for (const story of awaiting) expect(releaseText.includes(needles.get(story.id)!), `${story.id} is in the release build`).toBe(false);
  });

  it("stops at a bad commit variable and names it", async () => {
    await expect(buildApp({ TICKERTAPE_COMMIT: "nothex" })).rejects.toThrow(/TICKERTAPE_COMMIT/);
  });
});
