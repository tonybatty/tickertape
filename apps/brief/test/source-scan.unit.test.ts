import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const APP = fileURLToPath(new URL("..", import.meta.url));

function filesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist" || name === "out") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...filesUnder(path));
    else if (/\.(ts|js|mjs|css|html)$/.test(name)) out.push(path);
  }
  return out;
}

const rel = (p: string) => relative(APP, p).split("\\").join("/");
const SCAN_FILES = ["test/source-scan.unit.test.ts", "test/network-scan.unit.test.ts"];

describe("source scan", () => {
  it("keeps the receipt code pure", () => {
    const files = filesUnder(join(APP, "src/receipt"));
    expect(files.length).toBeGreaterThan(0);
    const banned = ['from "vue"', "window.", "navigator", "localStorage", "fetch(", "document.createElement", "document.querySelector", "document.getElementById", "document.body", "Date.now", "Math.random", "performance.now"];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const word of banned) expect(text.includes(word), `${rel(file)}: ${word}`).toBe(false);
      if (!file.endsWith("date.ts")) expect(text.includes("new Date("), `${rel(file)}: new Date(`).toBe(false);
    }
  });

  it("imports the story library, deploy and the kit only where allowed", () => {
    const files = filesUnder(APP);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const r = rel(file);
      const text = readFileSync(file, "utf8");
      if (SCAN_FILES.includes(r)) continue;
      if (text.includes('from "@tickertape/story-library"')) expect(r).toBe("src/stories.ts");
      if (r.startsWith("src/") && text.includes('from "@tickertape/deploy"')) expect(r).toBe("src/site.ts");
      expect(/from "(\.\.\/)+kit\//.test(text) || text.includes('from "kit/'), r).toBe(false);
    }
  });

  it("uses the network only in usePaper.ts", () => {
    const files = filesUnder(APP);
    for (const file of files) {
      const r = rel(file);
      if (SCAN_FILES.includes(r) || r === "src/ui/usePaper.ts") continue;
      const text = readFileSync(file, "utf8");
      for (const word of ["fetch(", "XMLHttpRequest", "WebSocket"]) expect(text.includes(word), `${r}: ${word}`).toBe(false);
    }
  });
});
