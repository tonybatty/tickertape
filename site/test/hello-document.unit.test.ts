import { readFileSync } from "node:fs";
import { COMPONENTS } from "../../kit/core/src/components/index";
import { describe, expect, test } from "vitest";

// Feature: site, hello document rules. Validates: Requirements 3.1, 6.3, 6.4
const read = (file: string): string => readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8");

describe("hello-document.ts", () => {
  const source = read("hello-document.ts");

  test("24 lines or fewer, one export", () => {
    expect(source.replace(/\n$/, "").split("\n").length).toBeLessThanOrEqual(24);
    expect([...source.matchAll(/^export\s+(\w+\s+\w+)/gm)].map((m) => m[1])).toEqual(["const helloDocument"]);
  });

  test("names masthead, ornament and one more piece of the kit", () => {
    const names = COMPONENTS.map((c) => c.name);
    expect(source).toContain('"masthead"');
    expect(source).toContain('"ornament"');
    const others = names.filter((name) => name !== "masthead" && name !== "ornament" && source.includes(`"${name}"`));
    expect(others.length).toBeGreaterThanOrEqual(1);
  });

  test("no function and no top-level call", () => {
    expect(source).not.toMatch(/\bfunction\b|=>/);
    expect(source.split("\n").filter((line) => /^[A-Za-z_$][\w$.]*\(/.test(line))).toEqual([]);
  });

  test("hello-receipt.ts imports it", () => {
    expect(read("hello-receipt.ts")).toMatch(/from "\.\/hello-document"/);
  });
});
