import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

// Feature: site, package set-up. Validates: Requirements 10.1, 11.1, 11.8, 11.9
const read = (file: string): Record<string, any> => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));

describe("site/package.json", () => {
  const pkg = read("package.json");

  test("name and scripts", () => {
    expect(pkg["name"]).toBe("@tickertape/site");
    for (const script of ["dev", "build", "preview"]) expect(typeof pkg["scripts"][script]).toBe("string");
  });

  test("the kit comes in as workspace packages, with vue", () => {
    expect(pkg["dependencies"]).toEqual({
      "@tickertape/core": "workspace:*",
      "@tickertape/deploy": "workspace:*",
      "@tickertape/web": "workspace:*",
      vue: expect.any(String),
    });
  });

  test("playwright and vite are dev dependencies, and nothing else runs on the page", () => {
    expect(Object.keys(pkg["devDependencies"])).toEqual(expect.arrayContaining(["playwright", "vite"]));
    // Tooling the tests need, the same set the apps use. No package that reaches the page.
    const tooling = ["@types/node", "fast-check", "playwright", "typescript", "vite", "vitest"];
    expect(Object.keys(pkg["devDependencies"]).filter((name) => !tooling.includes(name))).toEqual([]);
  });

  test("the tsconfig includes src, test and vite.config.ts", () => {
    const tsconfig = read("tsconfig.json");
    expect(tsconfig["include"]).toEqual(expect.arrayContaining(["src", "test", "vite.config.ts"]));
  });

  test("playwright has the clock API", () => {
    const lock = readFileSync(new URL("../../pnpm-lock.yaml", import.meta.url), "utf8");
    const match = /^ {2}playwright@(\d+)\.(\d+)\./m.exec(lock);
    expect(match).not.toBeNull();
    const [major, minor] = [Number(match?.[1]), Number(match?.[2])];
    expect(major > 1 || (major === 1 && minor >= 45)).toBe(true);
  });
});
