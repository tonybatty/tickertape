// Feature: morning-paper, Property 25: Nothing reaches the network from a test
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const APP = fileURLToPath(new URL("..", import.meta.url));
const SELF = ["test/network-scan.unit.test.ts", "test/source-scan.unit.test.ts"];

function filesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist" || name === "out") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...filesUnder(path));
    else if (/\.(ts|js|mjs)$/.test(name)) out.push(path);
  }
  return out;
}

describe("Property 25: Nothing reaches the network from a test", () => {
  it("has no network call in the tests, and the page's only fetch is in usePaper.ts", () => {
    const files = filesUnder(APP).filter((f) => !SELF.includes(relative(APP, f).split("\\").join("/")));
    expect(files.length).toBeGreaterThan(10);
    for (const file of files) {
      const r = relative(APP, file).split("\\").join("/");
      const text = readFileSync(file, "utf8");
      const banned = ["XMLHttpRequest", "WebSocket", "http.get(", "https.get(", "http.request(", "https.request(", "net.connect(", "undici"];
      for (const word of banned) expect(text.includes(word), `${r}: ${word}`).toBe(false);
      if (r !== "src/ui/usePaper.ts") expect(text.includes("fetch("), `${r}: fetch(`).toBe(false);
    }
  });

  it("blocks every host but 127.0.0.1 in the Browser_Test", () => {
    const e2e = readFileSync(join(APP, "test/e2e/print.e2e.test.ts"), "utf8");
    expect(e2e).toContain('host === "127.0.0.1"');
    expect(e2e).toContain("route.abort()");
    expect(e2e).toContain('serviceWorkers: "block"');
  });
});
