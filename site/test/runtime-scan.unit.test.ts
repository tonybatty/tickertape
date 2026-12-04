import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { REPO_URL } from "../src/copy";

// Feature: site, Property 16 (source half): Version, tokens and runtime stay clean. Validates: Requirements 4.3, 8.7, 11.5, 11.6, 11.8
const siteRoot = fileURLToPath(new URL("../", import.meta.url));

function sources(dir: string): { path: string; text: string }[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" || entry.name === "dist" || entry.name === "test" ? [] : sources(full);
    return /\.(ts|css|html|json)$/.test(entry.name) ? [{ path: full, text: readFileSync(full, "utf8") }] : [];
  });
}

describe("what the page's own code may do", () => {
  const src = sources(join(siteRoot, "src"));

  test("no worker, no fetch, no socket, no address but the repository", () => {
    for (const { path, text } of src) {
      for (const bad of ["serviceWorker", "fetch(", "XMLHttpRequest", "WebSocket"]) expect({ path, has: text.includes(bad) }).toEqual({ path, has: false });
      for (const address of text.match(/https?:\/\/[^\s"'`)]+/g) ?? []) expect({ path, address: address.startsWith(REPO_URL) }).toEqual({ path, address: true });
    }
  });

  test("no import of a path into kit/ in src, and the page's HTML has none", () => {
    // site/vite.config.ts is the one exception, for the reason written at its top: Vite 5 cannot load the kit by name there.
    for (const { path, text } of [...src, { path: "index.html", text: readFileSync(join(siteRoot, "index.html"), "utf8") }]) {
      expect({ path, has: /from\s+"[^"]*\bkit\//.test(text) }).toEqual({ path, has: false });
    }
  });

  test("main.ts takes only PrinterRow, ScreenPrinter and usePrinting from the Vue entry (PrinterRow: printer-settings spec, Requirement 1.1)", () => {
    const main = readFileSync(join(siteRoot, "src/main.ts"), "utf8");
    const imports = [...main.matchAll(/import\s*\{([^}]*)\}\s*from\s*"@tickertape\/web\/vue"/g)].flatMap((m) => m[1]!.split(",").map((n) => n.trim()).filter(Boolean));
    expect(imports.sort()).toEqual(["PrinterRow", "ScreenPrinter", "usePrinting"]);
  });

  test("no file outside test/ holds the site's own address", () => {
    for (const { path, text } of sources(siteRoot)) expect({ path, has: text.includes("/tickertape/") }).toEqual({ path, has: false });
  });
});
