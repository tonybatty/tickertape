import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { SCREEN_TEXT } from "../src/index.js";

// Requirements 18.4, 19.1, 19.4, 19.5, 19.6, 19.7. The build runs into a temporary folder outside
// the repo, so no build folder is left behind. Nothing here uses the network.

const webRoot = resolve(import.meta.dirname, "..");
const demoRoot = join(webRoot, "demo");

function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

const demoSource = (): string =>
  readdirSync(demoRoot)
    .filter((name) => name.endsWith(".ts") || name.endsWith(".html"))
    .map((name) => readFileSync(join(demoRoot, name), "utf8"))
    .join("\n");

describe("the demo build", () => {
  let out = "";
  beforeAll(() => {
    out = mkdtempSync(join(tmpdir(), "tickertape-demo-"));
    execFileSync("pnpm", ["exec", "vite", "build", "demo", "--outDir", out, "--emptyOutDir"], { cwd: webRoot, stdio: "pipe" });
  }, 120_000);
  afterAll(() => {
    if (out !== "") rmSync(out, { recursive: true, force: true });
  });

  test("index.html exists and points to no other site", () => {
    const html = readFileSync(join(out, "index.html"), "utf8");
    const addresses = [...html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']*)["']/gi)].map((m) => m[1]!);
    expect(addresses.length).toBeGreaterThan(0);
    for (const address of addresses) expect(address).not.toMatch(/^(?:https?:|\/\/)/i);
  });

  test("no built file fetches another site", () => {
    const files = filesUnder(out);
    expect(files.length).toBeGreaterThan(1);
    for (const file of files) expect(readFileSync(file, "utf8")).not.toMatch(/fetch\(\s*["'`](?:https?:)?\/\//);
  });
});

describe("the demo source", () => {
  test("takes its words from the text table and saves under tickertape-demo", () => {
    const source = demoSource();
    expect(SCREEN_TEXT.printButton).toBe("Print receipt");
    expect(SCREEN_TEXT.connectButton).toBe("Connect a printer");
    expect(source).not.toContain(SCREEN_TEXT.printButton);
    expect(source).not.toContain(SCREEN_TEXT.connectButton);
    expect(source).toContain('"tickertape-demo"');
  });

  test("shows DevRuler only in a development build", () => {
    const source = demoSource();
    expect(source).toContain("import.meta.env.DEV");
    expect(source).not.toMatch(/developer\s*[:=]\s*true/);
  });

  test("gives usePrinting the reduced-motion setting and turns a skip into finishFeed", () => {
    const source = demoSource();
    expect(source).toMatch(/reducedMotion:\s*browserReducedMotion/);
    expect(source).toContain('from "@tickertape/web/dom"');
    expect(source).toMatch(/onSkip:[^\n]*finishFeed/);
  });
});
