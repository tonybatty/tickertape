import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { assembleArtifact, type ArtifactSources } from "../src/artifact.js";
import type { FileMap } from "../src/types.js";
import { VERSION } from "./fixtures.js";

const segment = fc.stringMatching(/^[a-z0-9]{1,6}$/);
const extraPath = fc
  .array(segment, { minLength: 1, maxLength: 3 })
  .map((parts) => `x/${parts.join("/")}.txt`);

/** A build: an index.html and a few other files that are not at a reserved path. */
const build = fc
  .array(fc.tuple(extraPath, fc.string({ maxLength: 10 })), { maxLength: 6 })
  .map((entries): FileMap => ({ "index.html": "<p>home</p>", ...Object.fromEntries(entries) }));

const maybe = build.chain((b) => fc.constantFrom<FileMap | null>(b, b, null));

describe("assembleArtifact", () => {
  // Feature: deploy-workflow, Property 17: Assembly puts each build in its own folder
  it("Property 17: each build lands in its own folder, nothing is lost, and only 404.html, build.json and placeholders are new", () => {
    fc.assert(
      fc.property(maybe, maybe, maybe, (site, stories, paper) => {
        const sources: ArtifactSources = { site, stories, paper };
        const result = assembleArtifact(sources, VERSION);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const expected = new Set<string>(["404.html", "build.json"]);
        for (const [name, source] of Object.entries(sources) as Array<[string, FileMap | null]>) {
          const prefix = name === "site" ? "" : `${name}/`;
          if (source === null) {
            // A missing build gets one placeholder at its index.html, and nothing else under its folder.
            expected.add(`${prefix}index.html`);
            expect(String(result.files[`${prefix}index.html`])).toContain("data-placeholder");
          } else {
            for (const [path, content] of Object.entries(source)) {
              expected.add(prefix + path);
              expect(result.files[prefix + path]).toBe(content);
            }
          }
        }
        expect(new Set(Object.keys(result.files))).toEqual(expected);
      }),
      { numRuns: 200 },
    );
  });

  // Feature: deploy-workflow, Property 17: Assembly puts each build in its own folder
  it("Property 17: one, two and three missing builds still give ok", () => {
    const real = { "index.html": "<p>x</p>" };
    for (const sources of [
      { site: null, stories: real, paper: real },
      { site: real, stories: null, paper: null },
      { site: null, stories: null, paper: null },
    ] as ArtifactSources[]) {
      expect(assembleArtifact(sources, VERSION).ok).toBe(true);
    }
  });

  // Feature: deploy-workflow, Property 17: Assembly puts each build in its own folder
  it("Property 17: a build with no index.html, or a file on a reserved path, fails and names the source", () => {
    const real = { "index.html": "<p>x</p>" };
    const bad: Array<[string, ArtifactSources]> = [
      ["site", { site: { "a.txt": "x" }, stories: real, paper: real }],
      ["stories", { site: real, stories: { "a.txt": "x" }, paper: real }],
      ["paper", { site: real, stories: real, paper: {} }],
      ["site", { site: { ...real, "404.html": "x" }, stories: real, paper: real }],
      ["site", { site: { ...real, "build.json": "x" }, stories: real, paper: real }],
      ["site", { site: { ...real, "paper/index.html": "x" }, stories: real, paper: real }],
      ["stories", { site: real, stories: { ...real, "../paper/index.html": "x" }, paper: real }],
      ["paper", { site: real, stories: real, paper: { ...real, "/etc/x": "x" } }],
    ];
    for (const [source, sources] of bad) {
      const result = assembleArtifact(sources, VERSION);
      expect(result.ok, source).toBe(false);
      if (!result.ok) expect(result.source).toBe(source);
    }
  });
});
