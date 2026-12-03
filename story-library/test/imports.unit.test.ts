import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = fileURLToPath(new URL("../src/", import.meta.url));

const SPECIFIER = /^\s*(?:import|export)\b[^;]*?\bfrom\s+["']([^"']+)["']|^\s*import\s+["']([^"']+)["']/gm;

function specifiersOf(file: string): string[] {
  const text = readFileSync(file, "utf8");
  return [...text.matchAll(SPECIFIER)].map((m) => (m[1] ?? m[2]) as string);
}

/** Every file reachable from index.ts, with the specifiers seen along the way. */
function reach(): { files: string[]; specifiers: string[] } {
  const seen = new Set<string>();
  const specifiers: string[] = [];
  const queue = [join(SRC, "index.ts")];
  while (queue.length > 0) {
    const file = queue.pop() as string;
    if (seen.has(file)) continue;
    seen.add(file);
    for (const spec of specifiersOf(file)) {
      specifiers.push(spec);
      if (spec.startsWith(".")) queue.push(resolve(dirname(file), spec.replace(/\.js$/, ".ts")));
    }
  }
  return { files: [...seen].map((f) => relative(SRC, f).replace(/\\/g, "/")).sort(), specifiers };
}

function allFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? allFiles(path) : [path];
  });
}

describe("the import graph of src/index.ts", () => {
  const storyFiles = readdirSync(join(SRC, "data/stories")).map((f) => `data/stories/${f}`);

  it("reaches exactly the allowed files", () => {
    const allowed = ["index.ts", "types.ts", "words.ts", "held.ts", "select.ts", "load.ts", "printText.ts", "data/index.ts", "data/reviews.ts", "data/rejections.ts", ...storyFiles].sort();
    expect(reach().files).toEqual(allowed);
    expect(storyFiles).toHaveLength(44);
  });

  it("imports no Node module, vite or core package, and none of the Node-side files", () => {
    const { specifiers } = reach();
    for (const spec of specifiers) {
      expect(spec, spec).not.toMatch(/^node:/);
      expect(spec, spec).not.toBe("vite");
      expect(spec, spec).not.toBe("@tickertape/core");
      expect(spec, spec).not.toMatch(/(?:^|\/)(?:printable|store|status|shelves|check)\.js$/);
      expect(spec, spec).not.toMatch(/(?:^|\/)(?:commands|scripts)\//);
    }
  });

  it("finds specifiers at all, so the scan cannot pass by reading nothing", () => {
    expect(reach().specifiers.length).toBeGreaterThan(10);
    expect(allFiles(SRC).length).toBeGreaterThan(30);
  });
});
