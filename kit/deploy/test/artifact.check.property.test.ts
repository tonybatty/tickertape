import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { assembleArtifact, checkArtifact, type ArtifactDefectKind } from "../src/artifact.js";
import { manifestFor } from "../src/manifest.js";
import { appBase } from "../src/paths.js";
import type { FileMap } from "../src/types.js";
import { cleanSources, VERSION } from "./fixtures.js";

function assemble(without: Array<"site" | "stories" | "paper"> = []): FileMap {
  const result = assembleArtifact(cleanSources(without), VERSION);
  if (!result.ok) throw new Error(result.message);
  return result.files;
}

const read = (files: FileMap, path: string): string => String(files[path]);
const edit = (files: FileMap, path: string, change: (text: string) => string): FileMap => {
  const out = { ...files, [path]: change(read(files, path)) };
  if (out[path] === files[path]) throw new Error(`The fault did not change ${path}`);
  return out;
};
const without = (files: FileMap, path: string): FileMap => {
  if (!(path in files)) throw new Error(`No file ${path}`);
  const out = { ...files };
  delete out[path];
  return out;
};
const VERSION_ELEMENT = /<p class="build-version" data-build-version>[^<]*<\/p>/;

interface Fault {
  name: string;
  /** The file the fault is put in. Pairs use two different files. */
  target: string;
  apply(files: FileMap): FileMap;
  expect: [ArtifactDefectKind, string];
}

const faults: Fault[] = [
  { name: "missing stories index", target: "stories/index.html", apply: (f) => without(f, "stories/index.html"), expect: ["missing-file", "stories/index.html"] },
  { name: "missing site index", target: "index.html", apply: (f) => without(f, "index.html"), expect: ["missing-file", "index.html"] },
  { name: "missing 404", target: "404.html", apply: (f) => without(f, "404.html"), expect: ["missing-file", "404.html"] },
  { name: "missing build.json", target: "build.json", apply: (f) => without(f, "build.json"), expect: ["missing-file", "build.json"] },
  { name: "missing sw.js", target: "paper/sw.js", apply: (f) => without(f, "paper/sw.js"), expect: ["missing-file", "paper/sw.js"] },
  { name: "missing manifest", target: "paper/manifest.webmanifest", apply: (f) => without(f, "paper/manifest.webmanifest"), expect: ["missing-file", "paper/manifest.webmanifest"] },
  { name: "no version element", target: "stories/index.html", apply: (f) => edit(f, "stories/index.html", (t) => t.replace(VERSION_ELEMENT, "")), expect: ["missing-version", "stories/index.html"] },
  { name: "stale token", target: "paper/index.html", apply: (f) => edit(f, "paper/index.html", (t) => t + "<!-- %BUILD_VERSION% -->"), expect: ["stale-token", "paper/index.html"] },
  {
    name: "different version",
    target: "index.html",
    apply: (f) => edit(f, "index.html", (t) => t.replace(/(data-build-version>)[^<]*/, "$1Build 1111111, 1 January 2026")),
    expect: ["wrong-version", "index.html"],
  },
  { name: "broken link", target: "stories/index.html", apply: (f) => edit(f, "stories/index.html", (t) => t + `<img src="${appBase("stories")}assets/none.png">`), expect: ["broken-link", "stories/index.html"] },
  { name: "address outside the base", target: "paper/index.html", apply: (f) => edit(f, "paper/index.html", (t) => t + `<img src="/other/x.png">`), expect: ["outside-base", "paper/index.html"] },
  { name: "relative address", target: "stories/index.html", apply: (f) => edit(f, "stories/index.html", (t) => t + `<img src="assets/x.png">`), expect: ["outside-base", "stories/index.html"] },
  { name: "site has no link to paper", target: "index.html", apply: (f) => edit(f, "index.html", (t) => t.replace(/<a href="\/tickertape\/paper\/">[^<]*<\/a>/, "")), expect: ["missing-link", "index.html"] },
  { name: "app has no link back", target: "paper/index.html", apply: (f) => edit(f, "paper/index.html", (t) => t.replace(/<a href="\/tickertape\/">[^<]*<\/a>/, "")), expect: ["missing-link", "paper/index.html"] },
  {
    name: "manifest scope wrong",
    target: "stories/manifest.webmanifest",
    apply: (f) => edit(f, "stories/manifest.webmanifest", (t) => t.replace(/"scope":"[^"]*"/, '"scope":"/tickertape/"')),
    expect: ["bad-manifest", "stories/manifest.webmanifest"],
  },
  { name: "manifest icon missing", target: "paper/icon-512.png", apply: (f) => without(f, "paper/icon-512.png"), expect: ["bad-manifest", "paper/manifest.webmanifest"] },
  { name: "404 relative address", target: "404.html", apply: (f) => edit(f, "404.html", (t) => t.replace("</main>", `<a href="other.html">x</a></main>`)), expect: ["bad-404", "404.html"] },
  { name: "404 script", target: "404.html", apply: (f) => edit(f, "404.html", (t) => t.replace("</main>", `<script>var a = 1;</script></main>`)), expect: ["bad-404", "404.html"] },
  { name: "404 no link home", target: "404.html", apply: (f) => edit(f, "404.html", (t) => t.replace(/<a href="\/tickertape\/">[^<]*<\/a>/, "Go away")), expect: ["bad-404", "404.html"] },
];

const key = (kind: string, file: string): string => `${kind} ${file}`;
const found = (files: FileMap): string[] => checkArtifact(files).map((d) => key(d.kind, d.file)).sort();

describe("checkArtifact", () => {
  // Feature: deploy-workflow, Property 16: The checker finds each fault, and only that fault
  it("Property 16: a clean Artifact has no defect, with any set of builds replaced by placeholders", () => {
    const names = ["site", "stories", "paper"] as const;
    fc.assert(
      fc.property(fc.subarray([...names]), (missing) => {
        expect(checkArtifact(assemble(missing))).toEqual([]);
      }),
      { numRuns: 100 },
    );
  });

  // machine-stories: the shared header links an app page to the other apps.
  it("lets an app page link to the other app, and still reports a link to a file that is not there", () => {
    const clean = assemble();
    const link = (target: string) => edit(clean, "stories/index.html", (t) => t + `<a href="${target}">x</a>`);
    expect(checkArtifact(link(appBase("paper")))).toEqual([]);
    expect(checkArtifact(link(`${appBase("paper")}missing.html`)).map((d) => d.kind)).toEqual(["broken-link"]);
  });

  // Feature: deploy-workflow, Property 16: The checker finds each fault, and only that fault
  it("Property 16: each fault alone gives a defect of exactly its kind and file, and no other", () => {
    const clean = assemble();
    fc.assert(
      fc.property(fc.constantFrom(...faults), (fault) => {
        expect(found(fault.apply(clean)), fault.name).toEqual([key(...fault.expect)]);
      }),
      { numRuns: 100 },
    );
    for (const fault of faults) expect(found(fault.apply(clean)), fault.name).toEqual([key(...fault.expect)]);
  });

  // Feature: deploy-workflow, Property 16: The checker finds each fault, and only that fault
  it("Property 16: faults in different files together give every one of them", () => {
    const clean = assemble();
    fc.assert(
      fc.property(fc.constantFrom(...faults), fc.constantFrom(...faults), (a, b) => {
        // Two faults in one file, or in a file and the file that names it, can hide each other.
        fc.pre(a.target !== b.target && a.expect[1] !== b.expect[1]);
        // Without build.json there is no version to compare a page with.
        fc.pre(!(a.target === "build.json" && b.expect[0] === "wrong-version") && !(b.target === "build.json" && a.expect[0] === "wrong-version"));
        const files = b.apply(a.apply(clean));
        expect(found(files)).toEqual([...new Set([key(...a.expect), key(...b.expect)])].sort());
      }),
      { numRuns: 300 },
    );
  });

  // Feature: deploy-workflow, Property 7: Every page is stamped
  it("Property 7: every HTML file of an assembled Artifact has a version element with the build.json text", () => {
    fc.assert(
      fc.property(fc.subarray(["site", "stories", "paper"] as const), (missing) => {
        const files = assemble([...missing]);
        const text = (JSON.parse(read(files, "build.json")) as { text: string }).text;
        const pages = Object.keys(files).filter((p) => p.endsWith(".html"));
        expect(pages).toContain("404.html");
        for (const page of pages) {
          const m = /data-build-version[^>]*>([^<]*)</.exec(read(files, page));
          expect(m?.[1], page).toBe(text);
          expect(read(files, page)).not.toContain("%BUILD_VERSION%");
        }
      }),
      { numRuns: 50 },
    );
  });

  // Feature: deploy-workflow, Property 14: A manifest is scoped to its app
  it("Property 14: a manifest with an id, start_url or scope that is not the app's base, or an icon that is not there, is bad-manifest", () => {
    const clean = assemble();
    const fields = ["id", "start_url", "scope"] as const;
    fc.assert(
      fc.property(fc.constantFrom("stories", "paper"), fc.constantFrom(...fields), fc.stringMatching(/^\/[a-z]{1,8}\/$/), (app, field, value) => {
        fc.pre(value !== appBase(app));
        const path = `${app}/manifest.webmanifest`;
        const manifest = JSON.parse(read(clean, path)) as Record<string, unknown>;
        manifest[field] = value;
        const files = { ...clean, [path]: JSON.stringify(manifest) };
        expect(found(files)).toEqual([key("bad-manifest", path)]);
      }),
      { numRuns: 100 },
    );
    // The manifest builder refuses the same faults before they reach an Artifact.
    expect(manifestFor("stories", { name: "x", shortName: "x", themeColor: "#000", backgroundColor: "#fff", icons: [] }).ok).toBe(false);
  });
});
