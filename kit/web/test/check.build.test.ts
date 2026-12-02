import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

// Requirements 5.4, 6.1, 6.2. The build runs into a temporary folder outside the repo, so no build
// folder is left behind. Nothing here uses the network.

const webRoot = resolve(import.meta.dirname, "..");
const repoRoot = resolve(webRoot, "../..");
const read = (path: string): Record<string, any> => JSON.parse(readFileSync(path, "utf8"));

function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

describe("the printer check page", () => {
  test("the root and kit/web package files hold check:dev and check:build", () => {
    for (const pkg of [read(join(repoRoot, "package.json")), read(join(webRoot, "package.json"))]) {
      expect(pkg.scripts["check:dev"]).toMatch(/check/);
      expect(pkg.scripts["check:build"]).toMatch(/check/);
    }
    expect(read(join(webRoot, "package.json")).scripts["check:dev"]).toBe("vite check");
  });

  test("the dev server listens on 127.0.0.1 only", () => {
    expect(readFileSync(join(webRoot, "check", "vite.config.ts"), "utf8")).toMatch(/host: "127\.0\.0\.1"/);
  });

  describe("the build", () => {
    let out = "";
    beforeAll(() => {
      out = mkdtempSync(join(tmpdir(), "tickertape-check-"));
      execFileSync("pnpm", ["exec", "vite", "build", "check", "--outDir", out, "--emptyOutDir"], { cwd: webRoot, stdio: "pipe" });
    }, 120_000);
    afterAll(() => {
      if (out !== "") rmSync(out, { recursive: true, force: true });
    });

    test("index.html exists, uses relative paths and points to no other site", () => {
      const html = readFileSync(join(out, "index.html"), "utf8");
      const addresses = [...html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']*)["']/gi)].map((m) => m[1]!);
      expect(addresses.length).toBeGreaterThan(0);
      for (const address of addresses) {
        expect(address).not.toMatch(/^(?:https?:|\/\/)/i);
        expect(address).not.toMatch(/^\//);
      }
    });

    test("no built file fetches another site", () => {
      const files = filesUnder(out);
      expect(files.length).toBeGreaterThan(1);
      for (const file of files) expect(readFileSync(file, "utf8")).not.toMatch(/fetch\(\s*["'`](?:https?:)?\/\//);
    });

    test("the built page holds the buttons Tony needs", () => {
      const script = filesUnder(out)
        .filter((file) => file.endsWith(".js"))
        .map((file) => readFileSync(file, "utf8"))
        .join("\n");
      for (const label of ["Find the printer", "Show all USB devices", "Print the ruler", "Test full cut", "Test partial cut"]) {
        expect(script).toContain(label);
      }
    });
  });
});
