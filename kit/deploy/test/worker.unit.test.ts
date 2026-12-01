import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ownsCache } from "../src/names.js";
import { appBase } from "../src/paths.js";
import { FakeResponse } from "./fakes/index.js";
import { config, ok, ORIGIN, startWorker } from "./worker.helpers.js";

const base = appBase("stories");
const index = `${base}index.html`;
const files = [index, `${base}app.js`];
const routes = { [index]: ok("INDEX"), [`${base}app.js`]: ok("APP") };

describe("worker examples", () => {
  it("install stores exactly the config files in the app's cache and calls skipWaiting", async () => {
    const scope = startWorker(config("stories", files), { routes });
    await scope.fire("install");
    const cache = scope.caches.caches.get("stories-shell-3f9a2c1")!;
    expect([...cache.entries.keys()].sort()).toEqual([...files].sort());
    expect(scope.caches.names()).toEqual(["stories-shell-3f9a2c1"]);
    expect(scope.record.skipWaiting).toBe(1);
  });

  it("a failed file fails the install", async () => {
    const scope = startWorker(config("stories", files), { routes: { [index]: ok() } });
    await expect(scope.fire("install")).rejects.toThrow();
    expect(scope.record.skipWaiting).toBe(0);
  });

  it("activate leaves the other app's cache and unrelated caches", async () => {
    const scope = startWorker(config("stories", files), {
      caches: ["stories-shell-old", "paper-shell-1111111", "random"],
      routes,
    });
    await scope.fire("install");
    await scope.fire("activate");
    expect(scope.caches.names().sort()).toEqual(["paper-shell-1111111", "random", "stories-shell-3f9a2c1"]);
  });

  it("a POST and a foreign scheme are not handled", async () => {
    const scope = startWorker(config("stories", files), { routes });
    expect((await scope.fireFetch(`${ORIGIN}${index}`, { method: "POST" })).handled).toBe(false);
    expect((await scope.fireFetch(`chrome-extension://abc${index}`)).handled).toBe(false);
  });

  it("a navigation with a working network gets the network's page, and the cache then holds it", async () => {
    const scope = startWorker(config("stories", files), { routes });
    await scope.fire("install");
    scope.fetch.routes[index] = ok("NEW");
    const out = await scope.fireFetch(`${ORIGIN}${index}`, { mode: "navigate" });
    expect((out.response as FakeResponse).body).toBe("NEW");
    expect((scope.caches.caches.get("stories-shell-3f9a2c1")!.entries.get(index) as FakeResponse).body).toBe("NEW");
  });

  it("a navigation with a failing network gets the cached page, or else the cached index page", async () => {
    const scope = startWorker(config("stories", [...files, `${base}about.html`]), {
      routes: { ...routes, [`${base}about.html`]: ok("ABOUT") },
    });
    await scope.fire("install");
    scope.fetch.offline = true;
    const about = await scope.fireFetch(`${ORIGIN}${base}about.html`, { mode: "navigate" });
    expect((about.response as FakeResponse).body).toBe("ABOUT");
    const other = await scope.fireFetch(`${ORIGIN}${base}nowhere`, { mode: "navigate" });
    expect((other.response as FakeResponse).body).toBe("INDEX");
  });

  it("a cached file is answered from the cache and the network is not called", async () => {
    const scope = startWorker(config("stories", files), { routes });
    await scope.fire("install");
    scope.fetch.calls.length = 0;
    const out = await scope.fireFetch(`${ORIGIN}${base}app.js`, { mode: "no-cors" });
    expect((out.response as FakeResponse).body).toBe("APP");
    expect(scope.fetch.calls).toEqual([]);
  });

  it("a failing request for an uncached file gets a 504", async () => {
    const scope = startWorker(config("stories", files), { routes });
    await scope.fire("install");
    scope.fetch.offline = true;
    const out = await scope.fireFetch(`${ORIGIN}${base}x.js`, { mode: "no-cors" });
    expect((out.response as FakeResponse).status).toBe(504);
  });

  it("a 404 answer from the network is not stored", async () => {
    const scope = startWorker(config("stories", files), { routes: { ...routes, [`${base}gone.js`]: { status: 404, type: "basic" } } });
    await scope.fire("install");
    const out = await scope.fireFetch(`${ORIGIN}${base}gone.js`, { mode: "no-cors" });
    expect((out.response as FakeResponse).status).toBe(404);
    expect(scope.caches.caches.get("stories-shell-3f9a2c1")!.entries.has(`${base}gone.js`)).toBe(false);
  });

  it("a request that climbs into the other app is not handled", async () => {
    const scope = startWorker(config("stories", files), { routes });
    expect((await scope.fireFetch(`${ORIGIN}${base}../paper/index.html`)).handled).toBe(false);
  });

  it("the worker core and ownsCache agree on 200 random names", async () => {
    const alphabet = fc.stringMatching(/^[a-zA-Z.-]{0,14}$/);
    const names = fc.oneof(alphabet, alphabet.map((s) => `stories-${s}`), alphabet.map((s) => `paper-${s}`), alphabet.map((s) => `stories${s}`));
    await fc.assert(
      fc.asyncProperty(fc.uniqueArray(names, { maxLength: 10 }), async (existing) => {
        const scope = startWorker(config("stories", []), { caches: existing });
        await scope.fire("activate");
        const deleted = scope.log.filter((l) => l.startsWith("delete:")).map((l) => l.slice(7));
        expect(deleted.sort()).toEqual(existing.filter((n) => ownsCache("stories", n) && n !== "stories-shell-3f9a2c1").sort());
      }),
      { numRuns: 200 },
    );
  });
});
