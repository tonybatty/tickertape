import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { formatReleaseCheck, runReleaseCheck, scanHistory } from "../src/release-check.js";
import { fakeGit, memFiles } from "./fakes/index.js";

const FAKE_SECRET = "AK" + "IA" + "ABCDEFGHIJKLMNOP";

const files = memFiles({
  "pnpm-lock.yaml": "x",
  "package.json": JSON.stringify({ packageManager: "pnpm@12.6.0", engines: { node: ">=22" } }),
  LICENSE: "MIT License",
});

const git = (history: string) =>
  fakeGit({ "ls-files .kiro": ".kiro/a.md", "check-ignore .kiro": { code: 1 }, "log --all -p": history });

describe("release check examples", () => {
  it("prints seven lines in the order of the steering file", () => {
    const text = formatReleaseCheck(runReleaseCheck({ readFile: files.readFile, exists: files.exists, git: git("") }));
    const lines = text.split("\n");
    expect(lines).toHaveLength(7);
    const steering = readFileSync(new URL("../../../.kiro/steering/release-check.md", import.meta.url), "utf8");
    const names = [...steering.matchAll(/^\d\. (.+)\.$/gm)].map((m) => m[1]!.replace(/`/g, "").toLowerCase());
    expect(names).toHaveLength(7);
    lines.forEach((line, i) => {
      expect(line.startsWith(`${i + 1}. `)).toBe(true);
      expect(line.toLowerCase()).toContain(names[i]!);
    });
  });

  it("the output of a failing item has the commit and the file, and not the secret", () => {
    const history = `commit abcdef1234567890abcdef1234567890abcdef12\n+++ b/src/config.ts\n+const k = "${FAKE_SECRET}";\n`;
    const text = formatReleaseCheck(runReleaseCheck({ readFile: files.readFile, exists: files.exists, git: git(history) }));
    expect(text).toContain("abcdef1");
    expect(text).toContain("src/config.ts");
    expect(text).not.toContain(FAKE_SECRET);
  });

  it("an allow-list entry skips one hit and no other", () => {
    const history =
      `commit abcdef1234567890abcdef1234567890abcdef12\n+++ b/fixtures/a.ts\n+const k = "${FAKE_SECRET}";\n` +
      `+++ b/src/b.ts\n+const k = "${FAKE_SECRET}";\n` +
      `commit 1234567890abcdef1234567890abcdef12345678\n+++ b/fixtures/a.ts\n+const k = "${FAKE_SECRET}";\n`;
    const allow = [{ commit: "abcdef1", file: "fixtures/a.ts", reason: "a test fixture" }];
    const hits = scanHistory(history, undefined, allow);
    expect(hits.map((h) => `${h.commit}:${h.file}`)).toEqual(["abcdef1:src/b.ts", "1234567:fixtures/a.ts"]);
  });

  it("finds the other kinds of secret", () => {
    const pem = "-----BEGIN " + "RSA PRIVATE KEY-----";
    const gh = "gh" + "p_" + "a".repeat(36);
    const pat = "github" + "_pat_" + "A".repeat(30);
    const generic = 'api_key = "' + "a1B2".repeat(6) + '"';
    for (const line of [pem, gh, pat, generic]) {
      expect(scanHistory(`commit abcdef1\n+++ b/x\n+${line}\n`), line).toHaveLength(1);
    }
    expect(scanHistory("commit abcdef1\n+++ b/x\n+const apiKey = process.env.KEY;\n")).toEqual([]);
  });
});
