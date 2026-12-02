import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

describe("the app package", () => {
  it("names its dependencies", () => {
    const pkg = JSON.parse(read("../package.json"));
    expect(pkg.name).toBe("@tickertape/app-brief");
    expect(pkg.dependencies["@tickertape/core"]).toBe("workspace:*");
    expect(pkg.dependencies["@tickertape/web"]).toBe("workspace:*");
    expect(pkg.dependencies.vue).toBeDefined();
    for (const dev of ["playwright", "vite", "fast-check", "@vue/server-renderer"]) expect(pkg.devDependencies[dev], dev).toBeDefined();
  });

  it("credits playwright in NOTICE", () => {
    expect(read("../../../NOTICE")).toMatch(/playwright/);
  });
});
