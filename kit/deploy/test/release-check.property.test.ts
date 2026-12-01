import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { releaseCheckPassed, runReleaseCheck } from "../src/release-check.js";
import { fakeGit, memFiles } from "./fakes/index.js";

// A fake secret, made from pieces so that the real history never holds one.
const FAKE_SECRET = "AK" + "IA" + "ABCDEFGHIJKLMNOP";

const goodFiles = (): Record<string, string> => ({
  "pnpm-lock.yaml": "lockfileVersion: 9",
  "package.json": JSON.stringify({ packageManager: "pnpm@12.6.0", engines: { node: ">=22" } }),
  LICENSE: "MIT License\n\nCopyright",
});

const cleanHistory = "commit 3f9a2c1000000000000000000000000000000000\ndiff --git a/a.ts b/a.ts\n+++ b/a.ts\n+const a = 1;\n";

const gitTable = (history: string, overrides: Record<string, { code?: number; stdout?: string }> = {}) =>
  fakeGit({
    "ls-files .kiro": ".kiro/steering/a.md\n",
    "check-ignore .kiro": { code: 1, stdout: "" },
    "log --all -p": history,
    ...overrides,
  });

const run = (
  files: Record<string, string>,
  git: ReturnType<typeof fakeGit>,
) => {
  const mem = memFiles(files);
  return runReleaseCheck({ readFile: mem.readFile, exists: mem.exists, git });
};

const statuses = (results: ReturnType<typeof run>): string[] => results.map((r) => r.status);

describe("release check", () => {
  // Feature: deploy-workflow, Property 20: The release check names what failed
  it("Property 20: a good tree passes items 1 to 4 and leaves 5 to 7 manual", () => {
    const results = run(goodFiles(), gitTable(cleanHistory));
    expect(statuses(results)).toEqual(["pass", "pass", "pass", "pass", "manual", "manual", "manual"]);
    expect(releaseCheckPassed(results)).toBe(true);
  });

  // Feature: deploy-workflow, Property 20: The release check names what failed
  it("Property 20: each fault fails exactly its item", () => {
    const faults: Array<{ item: number; files?: (f: Record<string, string>) => void; git?: Record<string, { code?: number; stdout?: string }>; history?: string }> = [
      { item: 1, files: (f) => delete f["pnpm-lock.yaml"] },
      { item: 1, files: (f) => (f["package.json"] = JSON.stringify({ engines: { node: ">=22" } })) },
      { item: 1, files: (f) => (f["package.json"] = JSON.stringify({ packageManager: "pnpm@12.6.0" })) },
      { item: 2, files: (f) => delete f["LICENSE"] },
      { item: 2, files: (f) => (f["LICENSE"] = "Apache License") },
      { item: 3, git: { "ls-files .kiro": { code: 0, stdout: "" } } },
      { item: 3, git: { "check-ignore .kiro": { code: 0, stdout: ".kiro\n" } } },
      { item: 4, history: cleanHistory + `+const key = "${FAKE_SECRET}";\n` },
    ];
    for (const fault of faults) {
      const files = goodFiles();
      fault.files?.(files);
      const results = run(files, gitTable(fault.history ?? cleanHistory, fault.git));
      const expected = ["pass", "pass", "pass", "pass", "manual", "manual", "manual"];
      expected[fault.item - 1] = "fail";
      expect(statuses(results), JSON.stringify(fault.item)).toEqual(expected);
      expect(releaseCheckPassed(results)).toBe(false);
    }
  });

  // Feature: deploy-workflow, Property 20: The release check names what failed
  it("Property 20: the evidence for a secret names the commit and the file, and not the secret", () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[0-9a-f]{40}$/),
        fc.stringMatching(/^[a-z]{1,8}\/[a-z]{1,8}\.ts$/),
        fc.stringMatching(/^[A-Z0-9]{16}$/),
        (commit, file, tail) => {
          const secret = "AK" + "IA" + tail;
          const history = `commit ${commit}\ndiff --git a/${file} b/${file}\n+++ b/${file}\n+const k = "${secret}";\n`;
          const four = run(goodFiles(), gitTable(history))[3]!;
          expect(four.status).toBe("fail");
          expect(four.evidence).toContain(commit.slice(0, 7));
          expect(four.evidence).toContain(file);
          expect(four.evidence).not.toContain(secret);
          expect(four.evidence).not.toContain(tail);
        },
      ),
      { numRuns: 100 },
    );
  });

  // Feature: deploy-workflow, Property 20: The release check names what failed
  it("Property 20: a history over 50 MB with no secret passes, with a warning that gives its size, read to the end", () => {
    const filler = "+" + "x".repeat(1_000_000) + "\n";
    const big = cleanHistory + filler.repeat(55);
    const results = run(goodFiles(), gitTable(big));
    expect(results[3]!.status).toBe("pass");
    expect(results[3]!.warnings).toHaveLength(1);
    expect(results[3]!.warnings[0]).toMatch(/History is \d+ MB/);
    const atTheEnd = run(goodFiles(), gitTable(big + `+const k = "${FAKE_SECRET}";\n`));
    expect(atTheEnd[3]!.status).toBe("fail");
  });

  // Feature: deploy-workflow, Property 20: The release check names what failed
  it("Property 20: a manual item never makes the check fail", () => {
    const results = run(goodFiles(), gitTable(cleanHistory));
    expect(results.filter((r) => r.status === "manual")).toHaveLength(3);
    expect(releaseCheckPassed(results)).toBe(true);
  });
});
