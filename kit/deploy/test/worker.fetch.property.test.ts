import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { APP_NAMES } from "../src/names.js";
import { appBase } from "../src/paths.js";
import { workerCacheName } from "../src/worker.js";
import { FakeResponse } from "./fakes/index.js";
import { config, ok, ORIGIN, startWorker } from "./worker.helpers.js";

const app = fc.constantFrom(...APP_NAMES);
const word = fc.stringMatching(/^[a-z0-9]{1,6}$/);

describe("worker fetch order", () => {
  // Feature: deploy-workflow, Property 23: A navigation shows the new build first
  it("Property 23: a navigation gets the new page and the cache then holds it, network before cache", async () => {
    await fc.assert(
      fc.asyncProperty(app, word, word, async (name, oldText, newText) => {
        fc.pre(oldText !== newText);
        const base = appBase(name);
        const page = `${base}index.html`;
        const cfg = config(name, [page]);
        const scope = startWorker(cfg, { routes: { [page]: ok(oldText) } });
        await scope.fire("install");
        scope.fetch.routes[page] = ok(newText);
        scope.log.length = 0;

        const out = await scope.fireFetch(`${ORIGIN}${page}`, { mode: "navigate" });
        expect((out.response as FakeResponse).body).toBe(newText);
        const cached = scope.caches.caches.get(workerCacheName(cfg))!.entries.get(page) as FakeResponse;
        expect(cached.body).toBe(newText);

        const firstFetch = scope.log.findIndex((l) => l.startsWith("fetch:"));
        const firstMatch = scope.log.findIndex((l) => l.startsWith("match:"));
        expect(firstFetch).toBeGreaterThanOrEqual(0);
        expect(firstMatch).toBe(-1);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: deploy-workflow, Property 23: A navigation shows the new build first
  it("Property 23: a cached file is answered from the cache and the network is not called", async () => {
    await fc.assert(
      fc.asyncProperty(app, word, word, async (name, oldText, newText) => {
        const base = appBase(name);
        const file = `${base}app.js`;
        const scope = startWorker(config(name, [file]), { routes: { [file]: ok(oldText) } });
        await scope.fire("install");
        scope.fetch.routes[file] = ok(newText);
        scope.log.length = 0;

        const out = await scope.fireFetch(`${ORIGIN}${file}`, { mode: "no-cors" });
        expect((out.response as FakeResponse).body).toBe(oldText);
        expect(scope.log.some((l) => l.startsWith("fetch:"))).toBe(false);
        expect(scope.log.findIndex((l) => l.startsWith("match:"))).toBeGreaterThanOrEqual(0);
      }),
      { numRuns: 100 },
    );
  });
});
