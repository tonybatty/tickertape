import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const rasterDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "raster");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "data" ? [] : sourceFiles(path);
    return path.endsWith(".ts") ? [path] : [];
  });
}

// Code only: the generated glyph tables are data, and comments may mention these words.
const stripComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const forbidden: readonly { name: string; pattern: RegExp }[] = [
  { name: "document.", pattern: /\bdocument\./ },
  { name: "window.", pattern: /\bwindow\./ },
  { name: "canvas", pattern: /\bcanvas\b/i },
  { name: "OffscreenCanvas", pattern: /OffscreenCanvas/ },
  { name: "a node: import", pattern: /from\s+["']node:/ },
  { name: "an fs, net, usb or bluetooth import", pattern: /from\s+["'](fs|net|usb|bluetooth|child_process|dgram|http|https)["']/ },
  { name: "require(", pattern: /\brequire\(/ },
  { name: "a Transport import", pattern: /from\s+["'][^"']*transport[^"']*["']/i },
];

describe("source scan (Requirements 3.8, 7.4, 7.5, 18.3)", () => {
  const files = sourceFiles(rasterDir);

  it("finds the raster sources", () => {
    expect(files.length).toBeGreaterThan(5);
  });

  for (const file of files) {
    it(`${relative(rasterDir, file)} uses no DOM, Node-only module, device access or Transport`, () => {
      const code = stripComments(readFileSync(file, "utf8"));
      for (const { name, pattern } of forbidden) expect(pattern.test(code), name).toBe(false);
    });
  }
});
