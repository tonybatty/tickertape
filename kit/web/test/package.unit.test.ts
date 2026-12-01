import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { layout } from "@tickertape/core";

// Requirements 1.1, 1.3, 1.4, 1.6, 18.3

const root = new URL("../../../", import.meta.url);
const readJson = (path: string): Record<string, any> => JSON.parse(readFileSync(new URL(path, root), "utf8"));

describe("the kit/web package", () => {
  test("@tickertape/core resolves by package name", () => {
    expect(typeof layout).toBe("function");
  });

  test("kit/core has an exports field for the entry", () => {
    expect(readJson("kit/core/package.json").exports).toEqual({ ".": "./src/index.ts" });
  });

  test("kit/web exports the three entries", () => {
    const pkg = readJson("kit/web/package.json");
    expect(pkg.exports["."]).toBe("./src/index.ts");
    expect(pkg.exports["./dom"]).toBe("./src/dom/index.ts");
    expect(pkg.exports["./vue"]).toBe("./src/vue/index.ts");
  });

  test("vue is an optional peer dependency and not a dependency", () => {
    const pkg = readJson("kit/web/package.json");
    expect(pkg.peerDependencies.vue).toBeDefined();
    expect(pkg.peerDependenciesMeta.vue.optional).toBe(true);
    expect(pkg.dependencies.vue).toBeUndefined();
    expect(pkg.dependencies["@tickertape/core"]).toBe("workspace:*");
  });

  test("the packages the spec names are listed somewhere", () => {
    const pkg = readJson("kit/web/package.json");
    const all = {
      ...pkg.dependencies,
      ...pkg.devDependencies,
      ...pkg.peerDependencies,
    };
    for (const name of ["@tickertape/core", "vue", "@vue/server-renderer", "vite", "fast-check"]) {
      expect(all[name], name).toBeDefined();
    }
  });

  test("NOTICE mentions each new runtime or bundled dependency", () => {
    const notice = readFileSync(new URL("NOTICE", root), "utf8");
    for (const name of ["vue", "@vue/server-renderer", "vite", "fast-check"]) {
      expect(notice, name).toContain(`${name} `);
    }
  });
});
