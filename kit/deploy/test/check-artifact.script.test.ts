import { rmSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { main } from "../scripts/check-artifact.js";
import { assembleArtifact } from "../src/artifact.js";
import { cleanSources, VERSION } from "./fixtures.js";
import { capture, rootScript, tempDir, writeFiles } from "./scripts.helpers.js";

function artifactFolder(): string {
  const dir = tempDir();
  const result = assembleArtifact(cleanSources(), VERSION);
  if (!result.ok) throw new Error(result.message);
  writeFiles(dir, result.files);
  return dir;
}

describe("check-artifact script", () => {
  it("returns 0 for a clean Artifact", async () => {
    const dir = artifactFolder();
    expect((await capture(() => main([dir], {}))).code).toBe(0);
  });

  it("returns 1 and names the defect when 404.html is gone", async () => {
    const dir = artifactFolder();
    rmSync(join(dir, "404.html"));
    const { code, out } = await capture(() => main([dir], {}));
    expect(code).toBe(1);
    expect(out).toContain("missing-file");
    expect(out).toContain("404.html");
  });

  it("returns 1 for a folder that does not exist", async () => {
    expect((await capture(() => main([join(tempDir(), "none")], {}))).code).toBe(1);
  });

  it("the root package.json has the deploy:check script", () => {
    expect(rootScript("deploy:check")).toBe("node --import ./kit/core/scripts/register.mjs kit/deploy/scripts/check-artifact.ts out/pages");
  });
});
