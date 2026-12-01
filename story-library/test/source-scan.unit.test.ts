import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = fileURLToPath(new URL("../src/", import.meta.url));

function allFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? allFiles(path) : [path];
  });
}

const FORBIDDEN = ["fetch(", "Math.random", "Date.now", "new Date", "node:http", "node:https", "node:net"];

describe("source scan of story-library/src", () => {
  const files = allFiles(SRC).filter((f) => f.endsWith(".ts"));

  it("scans a real set of files", () => {
    expect(files.length).toBeGreaterThan(30);
  });

  it("mentions no network, randomness or clock call", () => {
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const word of FORBIDDEN) expect(text.includes(word), `${relative(SRC, file)} mentions ${word}`).toBe(false);
    }
  });

  it("imports no node: module", () => {
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      expect(/from\s+["']node:/.test(text) || /import\s+["']node:/.test(text), relative(SRC, file)).toBe(false);
    }
  });
});
