import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { APP_NAMES, cacheName, ownsCache } from "../src/names.js";
import { appBase } from "../src/paths.js";
import { workerCacheName } from "../src/worker.js";
import { FakeResponse } from "./fakes/index.js";
import { config, ok, ORIGIN, startWorker } from "./worker.helpers.js";

const app = fc.constantFrom(...APP_NAMES);
const word = fc.stringMatching(/^[a-z0-9]{1,6}$/);
const commit = fc.stringMatching(/^[0-9a-f]{7}$/);

describe("worker caches", () => {
  // Feature: deploy-workflow, Property 11: A worker upgrade keeps other apps' caches
  it("Property 11: after activate the caches left are the foreign ones and the one current cache", async () => {
    const names = fc.oneof(
      app.chain((a) => word.map((w) => `${a}-shell-${w}`)),
      fc.constantFrom("stories", "storiesx-a", "Stories-a", "paper", "papers-x", "random", "other-shell-1"),
      word,
    );
    await fc.assert(
      fc.asyncProperty(app, commit, fc.uniqueArray(names, { maxLength: 12 }), async (name, c, existing) => {
        const base = appBase(name);
        const cfg = config(name, [`${base}index.html`], c);
        const scope = startWorker(cfg, { caches: existing, routes: { [`${base}index.html`]: ok() } });
        await scope.fire("install");
        await scope.fire("activate");
        const current = workerCacheName(cfg);
        const foreign = existing.filter((n) => !ownsCache(name, n));
        expect(new Set(scope.caches.names())).toEqual(new Set([...foreign, current]));
        for (const entry of scope.log) {
          if (entry.startsWith("delete:")) expect(ownsCache(name, entry.slice(7))).toBe(true);
        }
        expect(scope.record.claim).toBe(1);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: deploy-workflow, Property 12: Offline answers come from the app's own cache
  it("Property 12: with the network down, answers come from the app's own cache, or a 504", async () => {
    await fc.assert(
      fc.asyncProperty(app, commit, fc.uniqueArray(word, { minLength: 1, maxLength: 4 }), word, async (name, c, cached, missing) => {
        fc.pre(!cached.includes(missing));
        const base = appBase(name);
        const files = [`${base}index.html`, ...cached.map((w) => `${base}${w}.js`)];
        const routes = Object.fromEntries(files.map((f) => [f, ok(`body of ${f}`)]));
        const scope = startWorker(config(name, files, c), { routes });
        await scope.fire("install");
        scope.fetch.offline = true;
        const body = async (path: string, mode: string) =>
          ((await scope.fireFetch(`${ORIGIN}${path}`, { mode })).response as FakeResponse);

        for (const f of files) expect((await body(f, "no-cors")).body).toBe(`body of ${f}`);
        expect((await body(`${base}index.html`, "navigate")).body).toBe(`body of ${base}index.html`);
        // A page that is not cached gets the cached index page.
        expect((await body(`${base}${missing}/`, "navigate")).body).toBe(`body of ${base}index.html`);
        // A file that is not cached gets a 504.
        expect((await body(`${base}${missing}.js`, "no-cors")).status).toBe(504);

        const opened = scope.log.filter((l) => l.startsWith("open:")).map((l) => l.slice(5));
        expect(new Set(opened)).toEqual(new Set([cacheName(name, "shell", c)]));
      }),
      { numRuns: 100 },
    );
  });

  // Feature: deploy-workflow, Property 12: Offline answers come from the app's own cache
  it("Property 12: a network answer is stored if and only if it is 2xx and basic", async () => {
    await fc.assert(
      fc.asyncProperty(
        app,
        fc.integer({ min: 100, max: 599 }),
        fc.constantFrom("basic", "cors", "opaque", "default"),
        fc.constantFrom("navigate", "no-cors"),
        async (name, status, type, mode) => {
          const base = appBase(name);
          const path = `${base}a.js`;
          const cfg = config(name);
          const scope = startWorker(cfg, { routes: { [path]: { body: "A", status, type } } });
          const out = await scope.fireFetch(`${ORIGIN}${path}`, { mode });
          expect((out.response as FakeResponse).status).toBe(status);
          const stored = scope.caches.caches.get(workerCacheName(cfg))?.entries.has(path) ?? false;
          expect(stored).toBe(status >= 200 && status <= 299 && type === "basic");
        },
      ),
      { numRuns: 200 },
    );
  });
});
