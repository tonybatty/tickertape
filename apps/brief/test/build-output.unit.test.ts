import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "./e2e/harness.js";

let out = "";
beforeAll(async () => {
  out = await mkdtemp(join(tmpdir(), "paper-build-"));
  await buildApp(out);
}, 120_000);
afterAll(async () => {
  await rm(out, { recursive: true, force: true });
});

async function allFiles(dir: string): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await allFiles(path)));
    else found.push(path);
  }
  return found;
}

describe("the built app", () => {
  it("stamps the version and writes the worker and manifest", async () => {
    const html = await readFile(join(out, "index.html"), "utf8");
    expect(html).toMatch(/data-build-version>Build (local|[0-9a-f]{7}), \d+ \w+ \d{4}</);
    expect(html).not.toContain("%BUILD_VERSION%");
    expect(await readFile(join(out, "sw.js"), "utf8")).toContain("createTickertapeWorker");
    const manifest = JSON.parse(await readFile(join(out, "manifest.webmanifest"), "utf8"));
    for (const key of ["scope", "start_url", "id"]) expect(manifest[key]).toBe("/tickertape/paper/");
  });

  it("does not name the other app's path except for the QR address", async () => {
    for (const file of await allFiles(out)) {
      if (!/\.(html|js|css|webmanifest)$/.test(file) || file.endsWith("sw.js")) continue;
      const text = await readFile(file, "utf8");
      expect(text.includes("/tickertape/stories/"), file).toBe(false);
    }
  });

  it("keeps every settings key under paper.", async () => {
    const src = fileURLToPath(new URL("../src", import.meta.url));
    for (const file of await allFiles(src)) {
      const text = await readFile(file, "utf8");
      for (const m of text.matchAll(/saveSetting\([^,]+,\s*"(\w+)"/g)) {
        expect(["place", "todos", "note", "haunt", "partialCut", "budget", "weather", "news"]).toContain(m[1]);
      }
      expect(/localStorage\.setItem/.test(text), file).toBe(false);
    }
  });
});
