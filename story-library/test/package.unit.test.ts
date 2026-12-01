import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bodyFont } from "@tickertape/core";

const root = new URL("../../", import.meta.url);
const readJson = (path: string): Record<string, unknown> =>
  JSON.parse(readFileSync(new URL(path, root), "utf8")) as Record<string, unknown>;

describe("story-library package", () => {
  const pkg = readJson("story-library/package.json");

  it("has the package name and the two exports", () => {
    expect(pkg["name"]).toBe("@tickertape/story-library");
    expect(pkg["exports"]).toEqual({
      ".": "./src/index.ts",
      "./release-plugin": "./scripts/release-plugin.ts",
    });
  });

  it("has devDependencies only", () => {
    expect(pkg["dependencies"]).toBeUndefined();
    const dev = pkg["devDependencies"] as Record<string, string>;
    for (const name of ["@tickertape/core", "fast-check", "@types/node", "vite"]) {
      expect(dev[name], name).toBeTypeOf("string");
    }
  });

  it("has the six stories scripts in the root package.json", () => {
    const scripts = readJson("package.json")["scripts"] as Record<string, string>;
    for (const name of ["fetch", "review", "reject", "status", "shelves", "check"]) {
      expect(scripts[`stories:${name}`]).toBe(
        `node --import ./kit/core/scripts/register.mjs story-library/scripts/${name}.ts`,
      );
    }
  });

  it("ignores the Gutenberg cache", () => {
    const lines = readFileSync(new URL(".gitignore", root), "utf8").split("\n");
    expect(lines).toContain("story-library/.cache/");
  });

  it("lets the core package resolve by name", () => {
    const core = readJson("kit/core/package.json");
    expect((core["exports"] as Record<string, string>)["."]).toBe("./src/index.ts");
    expect(bodyFont.characters.has("é")).toBe(true);
  });
});
