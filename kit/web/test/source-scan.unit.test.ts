import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { describe, expect, test } from "vitest";

// Requirements 1.2, 1.5

const webRoot = new URL("../", import.meta.url).pathname;

function listFiles(dir: string, extension: RegExp): string[] {
  const out: string[] = [];
  let names: string[] = [];
  try {
    names = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of names) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...listFiles(path, extension));
    else if (extension.test(name)) out.push(path);
  }
  return out;
}

const rel = (path: string) => relative(webRoot, path).split(sep).join("/");
const sources = listFiles(join(webRoot, "src"), /\.ts$/);
const coreSources = sources.filter((p) => !rel(p).startsWith("src/dom/") && !rel(p).startsWith("src/vue/"));
const vueSources = sources.filter((p) => rel(p).startsWith("src/vue/"));
const testFiles = listFiles(join(webRoot, "test"), /\.ts$/);

// Strip comments so that a comment may name a banned word.
const code = (path: string) =>
  readFileSync(path, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");

const BANNED_IN_CORE = [
  'from "vue"',
  "document.",
  "window.",
  "navigator",
  "localStorage",
  "HTMLCanvasElement",
  "new Blob",
  "createObjectURL",
];

describe("source scan", () => {
  test("the scan lists the core files it looked at", () => {
    // index.ts is the first file that exists after task 1.
    expect(coreSources.map(rel)).toContain("src/index.ts");
    expect(coreSources.length).toBeGreaterThan(0);
  });

  test("no core file outside dom/ and vue/ touches the DOM or vue", () => {
    for (const file of coreSources) {
      const text = code(file);
      for (const word of BANNED_IN_CORE) {
        expect(text.includes(word), `${rel(file)} contains ${word}`).toBe(false);
      }
    }
  });

  test("vue/ files import only vue, the core and relative files in src/ outside dom/", () => {
    expect(vueSources.length).toBeGreaterThan(0);
    const srcRoot = join(webRoot, "src");
    const specifier = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)["']([^"']+)["']/g;
    for (const file of vueSources) {
      const text = code(file);
      for (const match of text.matchAll(specifier)) {
        const name = match[1]!;
        if (name === "vue" || name === "@tickertape/core") continue;
        const allowed = name.startsWith(".") && (() => {
          const target = resolve(dirname(file), name);
          const inside = relative(srcRoot, target).split(sep).join("/");
          return !inside.startsWith("..") && inside !== "dom" && !inside.startsWith("dom/");
        })();
        expect(allowed, `${rel(file)} imports "${name}"`).toBe(true);
      }
    }
  });

  test("no test reaches the network", () => {
    expect(testFiles.length).toBeGreaterThan(0);
    // This file names the banned words, so it is not scanned.
    for (const file of testFiles.filter((p) => !p.endsWith("source-scan.unit.test.ts"))) {
      const text = code(file);
      for (const word of ["fetch(", "XMLHttpRequest", "WebSocket"]) {
        expect(text.includes(word), `${rel(file)} contains ${word}`).toBe(false);
      }
    }
  });
});
