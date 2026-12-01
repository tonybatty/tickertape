import { describe, expect, it } from "vitest";
import { main } from "../scripts/release-check.js";
import { fakeGit, memFiles } from "./fakes/index.js";
import { capture, rootScript } from "./scripts.helpers.js";

const files = (license = "MIT License") =>
  memFiles({
    "pnpm-lock.yaml": "x",
    "package.json": JSON.stringify({ packageManager: "pnpm@12.6.0", engines: { node: ">=22" } }),
    LICENSE: license,
  });
const git = () => fakeGit({ "ls-files .kiro": ".kiro/a.md", "check-ignore .kiro": { code: 1 }, "log --all -p": "commit abcdef1\n+++ b/a.ts\n+x\n" });

describe("release-check script", () => {
  it("returns 0 for a good tree and prints one line for each of the seven items", async () => {
    const f = files();
    const { code, out } = await capture(() => main([], {}, { readFile: f.readFile, exists: f.exists, git: git() }));
    expect(code).toBe(0);
    const lines = out.split("\n").filter((l) => /^\d\. /.test(l));
    expect(lines.map((l) => l[0])).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
  });

  it("returns 1 when an item fails", async () => {
    const f = files("Apache License");
    const { code, out } = await capture(() => main([], {}, { readFile: f.readFile, exists: f.exists, git: git() }));
    expect(code).toBe(1);
    expect(out).toContain("2. ");
    expect(out).toContain("FAIL");
  });

  it("the root package.json has the release:check script", () => {
    expect(rootScript("release:check")).toBe("node --import ./kit/core/scripts/register.mjs kit/deploy/scripts/release-check.ts");
  });
});
