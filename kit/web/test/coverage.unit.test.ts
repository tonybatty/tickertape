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

  // Requirement 18.2: kit/web changes kit/core only by adding the `exports` field. This used to
  // diff `master...HEAD`, which is empty once the branch is merged, so it now checks the content:
  // core exports its source entry, and nothing in core reaches into kit/web or Vue.
  test("kit/core has the exports field and does not depend on kit/web or vue", () => {
    const pkg = JSON.parse(readFileSync(join(repoRoot, "kit/core/package.json"), "utf8"));
    expect(pkg.exports).toEqual({ ".": "./src/index.ts" });
    const coreFiles = walk(join(repoRoot, "kit/core/src")).filter((p) => /\.ts$/.test(p));
    expect(coreFiles.length).toBeGreaterThan(0);
    const bad = coreFiles.filter((p) => /from\s+["'](@tickertape\/web|vue)["'/]|kit\/web/.test(readFileSync(p, "utf8")));
    expect(bad).toEqual([]);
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
