import { describe, expect, it } from "vitest";
import { assembleArtifact, checkArtifact, findAddresses } from "../src/artifact.js";
import type { FileMap } from "../src/types.js";
import { cleanSources, VERSION } from "./fixtures.js";

const assemble = (without: Array<"site" | "stories" | "paper"> = []): FileMap => {
  const result = assembleArtifact(cleanSources(without), VERSION);
  if (!result.ok) throw new Error(result.message);
  return result.files;
};

describe("artifact examples", () => {
  it("the clean fixture has no defect", () => {
    expect(checkArtifact(assemble())).toEqual([]);
  });

  it("with stories as the only real build, site and paper are placeholders and nothing is missing", () => {
    const files = assemble(["site", "paper"]);
    expect(String(files["index.html"])).toContain("data-placeholder");
    expect(String(files["paper/index.html"])).toContain("data-placeholder");
    expect("paper/sw.js" in files).toBe(false);
    expect("paper/manifest.webmanifest" in files).toBe(false);
    expect(checkArtifact(files)).toEqual([]);
  });

  it("a source with files and no index.html fails and names the source", () => {
    const sources = { ...cleanSources(), paper: { "a.js": "x" } };
    const result = assembleArtifact(sources, VERSION);
    expect(!result.ok && result.source).toBe("paper");
  });

  it("build.json holds the commit, the date and the text", () => {
    expect(JSON.parse(String(assemble()["build.json"]))).toEqual({
      commit: VERSION.commit,
      date: "2026-12-03",
      text: "Build 3f9a2c1, 3 December 2026",
    });
  });

  it("an address that ends in a slash resolves to its index.html, and ? and # are ignored", () => {
    const files = assemble();
    files["index.html"] = String(files["index.html"]) + `<a href="/tickertape/stories/?x=1#y">a</a><a href="/tickertape/paper/#top">b</a>`;
    expect(checkArtifact(files)).toEqual([]);
  });

  it("an address with a scheme is not checked", () => {
    const files = assemble();
    files["index.html"] = String(files["index.html"]) + `<a href="https://example.test/nowhere">a</a><a href="mailto:a@b.test">b</a>`;
    expect(checkArtifact(files)).toEqual([]);
  });

  it("a link written in single quotes is reported as broken-link, not skipped", () => {
    const files = assemble();
    files["index.html"] = String(files["index.html"]) + `<a href='/tickertape/stories/'>a</a>`;
    expect(checkArtifact(files).map((d) => d.kind)).toEqual(["broken-link"]);
  });

  it("findAddresses reads href and src, and not data-src", () => {
    const found = findAddresses(`<a href="/a"><img src="/b" data-src="/c"><link href="/d">`);
    expect(found.map((f) => f.address)).toEqual(["/a", "/b", "/d"]);
  });
});
