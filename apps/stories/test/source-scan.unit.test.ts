import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Property 24 (source part). Validates: Requirements 1.3, 1.6, 1.7, 5.6, 11.6
const ROOT = fileURLToPath(new URL("..", import.meta.url));

function files(dir: string): string[] {
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? files(full) : [full];
  });
}

const scanned = ["src", "vite", "scripts"].flatMap((d) => files(join(ROOT, d))).filter((f) => /\.(ts|css)$/.test(f));
const read = (file: string): string => readFileSync(file, "utf8");
const rel = (file: string): string => relative(ROOT, file);
const where = (needle: RegExp | string): string[] =>
  scanned.filter((f) => (typeof needle === "string" ? read(f).includes(needle) : needle.test(read(f)))).map(rel).sort();

describe("source scan", () => {
  it("scans something", () => {
    expect(scanned.length).toBeGreaterThan(10);
  });

  it("writes no address by hand and fetches nothing", () => {
    expect(where("/tickertape/")).toEqual([]);
    for (const banned of ["fetch(", "XMLHttpRequest", "WebSocket", "EventSource"]) expect(where(banned), banned).toEqual([]);
    expect(where(/\bimport\(\s*["']https?:/)).toEqual([]);
  });

  it("calls Math.random in main.ts only", () => {
    expect(where("Math.random")).toEqual(["src/main.ts"]);
  });

  it("keeps the story library's runtime code out of the browser code", () => {
    const inSrc = scanned.filter((f) => rel(f).startsWith("src/"));
    for (const file of inSrc) {
      const text = read(file);
      expect(text, rel(file)).not.toMatch(/\b(countWords|loadStories)\b/);
      for (const line of text.split("\n")) {
        if (/from "@tickertape\/story-library/.test(line)) expect(line, rel(file)).toMatch(/^import type /);
      }
    }
  });

  it("touches localStorage in main.ts and settings.ts only, and never clears anything", () => {
    expect(where("localStorage")).toEqual(["src/main.ts", "src/settings.ts"]);
    expect(where("clearOwnData")).toEqual([]);
    expect(where("localStorage.clear")).toEqual([]);
  });
});
