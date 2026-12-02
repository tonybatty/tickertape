import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Requirements 1.1, 1.2, 1.3, 1.7.
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as {
  name: string;
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};
const html = readFileSync(join(ROOT, "index.html"), "utf8");

function filesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist") continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...filesUnder(full));
    else out.push(full);
  }
  return out;
}

describe("apps/stories package", () => {
  it("has the name, the scripts and the dependencies", () => {
    expect(pkg.name).toBe("@tickertape/app-stories");
    for (const script of ["dev", "build", "preview", "test"]) expect(pkg.scripts[script], script).toBeTypeOf("string");
    for (const dep of ["@tickertape/core", "@tickertape/web", "@tickertape/story-library", "@tickertape/deploy"]) {
      expect(pkg.dependencies[dep], dep).toBe("workspace:*");
    }
    const all = { ...pkg.dependencies, ...pkg.devDependencies };
    for (const dep of ["vue", "vite", "playwright", "fast-check", "@vue/server-renderer"]) expect(all[dep], dep).toBeTypeOf("string");
  });

  it("has a page with its words, one version element and one mount point", () => {
    expect(html).toContain("Story dispenser");
    expect(html).toContain("Pick how long you have. A story comes out of the slot.");
    expect(html.match(/data-build-version/g)).toHaveLength(1);
    expect(html.match(/%BUILD_VERSION%/g)).toHaveLength(1);
    expect(html.match(/<div id="app">/g)).toHaveLength(1);
    expect(html).not.toMatch(/(?:src|href)="(?:https?:)?\/\//);
  });

  it("holds no .vue file", () => {
    expect(filesUnder(ROOT).filter((file) => file.endsWith(".vue"))).toEqual([]);
  });
});
