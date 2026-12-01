import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { SCREEN_TEXT } from "../src/text.js";

// Requirements 1.4, 15.5, 18.2. The whole package against the spec.

const webRoot = join(import.meta.dirname, "..");
const repoRoot = join(webRoot, "..", "..");
const tasks = readFileSync(join(repoRoot, ".kiro/specs/browser-printing/tasks.md"), "utf8");

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

const git = (...args: string[]) =>
  execFileSync("git", args, { cwd: repoRoot, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const hasMaster = (() => {
  try {
    git("rev-parse", "--verify", "--quiet", "master");
    return true;
  } catch {
    return false;
  }
})();

describe("the whole package", () => {
  test("every Requirement from 1 to 20 appears in tasks.md", () => {
    const seen = new Set<number>();
    for (const line of tasks.split("\n")) {
      if (!/Requirements?\b/.test(line)) continue;
      for (const m of line.matchAll(/\b(\d{1,2})(?:\.\d+)?\b/g)) seen.add(Number(m[1]));
    }
    const missing = Array.from({ length: 20 }, (_, i) => i + 1).filter((n) => !seen.has(n));
    expect(missing).toEqual([]);
  });

  test("every Property from 1 to 32 has its tag in a test file", () => {
    const text = walk(join(webRoot, "test"))
      .filter((p) => /\.test\.ts$/.test(p))
      .map((p) => readFileSync(p, "utf8"))
      .join("\n");
    const missing = Array.from({ length: 32 }, (_, i) => i + 1).filter(
      (n) => !text.includes(`Feature: browser-printing, Property ${n}:`),
    );
    expect(missing).toEqual([]);
  });

  // Skipped, with the reason in the name, when the checkout has no master ref.
  test.skipIf(!hasMaster)("only kit/core/package.json changed in kit/core on this branch (needs a master ref)", () => {
    // shortcut: three dots compare with the merge base, so work merged into master after this
    // branch started does not count as a change here. Upgrade if the spec wants a tip diff.
    const changed = git("diff", "--name-only", "master...HEAD", "--", "kit/core").split("\n").filter(Boolean);
    expect(changed).toEqual(["kit/core/package.json"]);
  });

  test("no file under kit/web has an em dash", () => {
    const dash = String.fromCharCode(0x2014);
    const bad = walk(webRoot).filter((p) => {
      try {
        return readFileSync(p, "utf8").includes(dash);
      } catch {
        return false;
      }
    });
    expect(bad).toEqual([]);
  });

  test("no screen text has an exclamation mark", () => {
    const words = Object.values(SCREEN_TEXT).flatMap((v) => (typeof v === "string" ? [v] : Object.values(v as object)));
    expect(words.filter((w) => String(w).includes("!"))).toEqual([]);
    for (const file of [
      join(webRoot, "README.md"),
      join(webRoot, "docs", "first-real-print.md"),
      join(webRoot, "demo", "index.html"),
    ]) {
      const body = readFileSync(file, "utf8").replace(/<!doctype html>/i, "");
      expect(body, file).not.toContain("!");
    }
  });
});
