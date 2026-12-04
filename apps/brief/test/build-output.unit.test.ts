import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cacheName, siteLink } from "@tickertape/deploy";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "./e2e/harness.js";

let out = "";
beforeAll(async () => {
  out = await mkdtemp(join(tmpdir(), "paper-build-"));
  // A deployed build has a commit. Without one the stamp is empty and the page shows nothing.
  process.env["TICKERTAPE_COMMIT"] = "3f9a2c1" + "0".repeat(33);
  process.env["TICKERTAPE_COMMIT_DATE"] = "2026-12-03";
  try {
    await buildApp(out);
  } finally {
    delete process.env["TICKERTAPE_COMMIT"];
    delete process.env["TICKERTAPE_COMMIT_DATE"];
  }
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
    expect(html).toMatch(/data-build-version>Build 3f9a2c1, 3 December 2026</);
    expect(html).not.toContain("%BUILD_VERSION%");
    expect(await readFile(join(out, "sw.js"), "utf8")).toContain("createTickertapeWorker");
    const manifest = JSON.parse(await readFile(join(out, "manifest.webmanifest"), "utf8"));
    for (const key of ["scope", "start_url", "id"]) expect(manifest[key]).toBe("/tickertape/paper/");
  });

  it("names the paper cache starting with paper", async () => {
    const worker = await readFile(join(out, "sw.js"), "utf8");
    const config = /createTickertapeWorker\((\{.*\}), self\)/s.exec(worker);
    expect(config).not.toBeNull();
    const { app, commit } = JSON.parse(config![1]!) as { app: string; commit: string };
    expect(app).toBe("paper");
    expect(cacheName(app, "shell", commit).startsWith("paper")).toBe(true);
    // The worker opens its cache as app + "-shell-" + commit, the same shape cacheName gives.
    expect(worker).toContain('app + "-shell-" + config.commit');
    expect(cacheName(app, "shell", commit)).toBe(`paper-shell-${commit}`);
  });

  // The worker is matched by its whole name: a bundle hash can end in "sw" too ("index-BcK3gisw.js" did).
  it("links back to the site with siteLink()", async () => {
    const html = await readFile(join(out, "index.html"), "utf8");
    const js = (await Promise.all((await allFiles(out)).filter((f) => f.endsWith(".js") && basename(f) !== "sw.js").map((f) => readFile(f, "utf8")))).join("\n");
    const href = siteLink();
    expect(href.length).toBeGreaterThan(0);
    // The link is the Tickertape name in the shared header, which is in the page's own HTML (no-flash spec, requirement 2.1).
    expect(html).toContain(`<a class="tt-brand" href="${href}">`);
    expect(js).not.toContain("tt-brand");
  });

  // Found by tools/prove: Cache.addAll refuses a list that names one file twice, so the worker never installed and
  // the paper did not work offline.
  it("lists each file the worker keeps once only", async () => {
    const worker = await readFile(join(out, "sw.js"), "utf8");
    const config = /createTickertapeWorker\((\{.*\}), self\)/s.exec(worker);
    const { files } = JSON.parse(config![1]!) as { files: string[] };
    expect(files.length).toBeGreaterThan(3);
    expect(new Set(files).size).toBe(files.length);
  });

  // Found by tools/prove: `pnpm deploy:check` refused the page, so the publish workflow would stop at its build job.
  it("passes the publish check: absolute addresses under the app base and a link back in the page", async () => {
    const html = await readFile(join(out, "index.html"), "utf8");
    expect(html).toContain('href="/tickertape/paper/manifest.webmanifest"');
    expect(html).toContain('href="/tickertape/paper/icon-192.png"');
    expect(html).toContain(`href="${siteLink()}"`);
  });

  it("does not name the other app's path except for the QR address", async () => {
    for (const file of await allFiles(out)) {
      if (!/\.(html|js|css|webmanifest)$/.test(file) || basename(file) === "sw.js") continue;
      const text = await readFile(file, "utf8");
      // index.html holds the shared header, whose nav links to the other pages (no-flash spec, requirement 2.1).
      if (basename(file) === "index.html") continue;
      expect(text.includes("/tickertape/stories/"), file).toBe(false);
    }
  });

  it("keeps every settings key under paper.", async () => {
    const src = fileURLToPath(new URL("../src", import.meta.url));
    for (const file of await allFiles(src)) {
      const text = await readFile(file, "utf8");
      for (const m of text.matchAll(/saveSetting\([^,]+,\s*"(\w+)"/g)) {
        expect(["place", "todos", "note", "haunt", "partialCut", "budget", "weather", "news", "sections"]).toContain(m[1]);
      }
      expect(/localStorage\.setItem/.test(text), file).toBe(false);
    }
  });
});
