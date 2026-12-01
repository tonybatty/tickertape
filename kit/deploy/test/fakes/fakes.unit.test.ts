import { describe, expect, it } from "vitest";
import {
  FakeCacheStorage,
  FakeResponse,
  FakeServiceWorkerContainer,
  FakeStorage,
  fakeFetch,
  fakeGit,
  fakeWorkerScope,
  memFiles,
} from "./index.js";

describe("fakes", () => {
  it("FakeCacheStorage opens, puts, matches, lists and deletes, and logs each call", async () => {
    const storage = new FakeCacheStorage();
    const cache = await storage.open("a-shell-1");
    await cache.put("/x", new FakeResponse("hi"));
    expect(((await cache.match("/x")) as FakeResponse).body).toBe("hi");
    expect(await cache.match("/y")).toBeUndefined();
    expect(await storage.keys()).toEqual(["a-shell-1"]);
    expect(await storage.delete("a-shell-1")).toBe(true);
    expect(await storage.keys()).toEqual([]);
    expect(storage.log).toEqual([
      "open:a-shell-1",
      "put:a-shell-1:/x",
      "match:a-shell-1:/x",
      "match:a-shell-1:/y",
      "keys",
      "delete:a-shell-1",
      "keys",
    ]);
  });

  it("FakeStorage keeps length and insertion order, and removes keys", () => {
    const s = new FakeStorage();
    s.setItem("b", "1");
    s.setItem("a", "2");
    expect(s.length).toBe(2);
    expect(s.key(0)).toBe("b");
    expect(s.key(1)).toBe("a");
    expect(s.key(2)).toBeNull();
    s.removeItem("b");
    expect(s.length).toBe(1);
    expect(s.getItem("a")).toBe("2");
  });

  it("fakeWorkerScope fires handlers and records what the worker asks for", async () => {
    const scope = fakeWorkerScope("https://x.test", { routes: { "/a": { body: "A" } } });
    scope.addEventListener("install", (e) => {
      e.waitUntil(scope.skipWaiting());
    });
    scope.addEventListener("activate", (e) => {
      e.waitUntil(scope.clients.claim());
    });
    scope.addEventListener("fetch", (e) => {
      e.respondWith(scope.fetch(e.request));
    });
    await scope.fire("install");
    await scope.fire("activate");
    const out = await scope.fireFetch("https://x.test/a");
    expect(out.handled).toBe(true);
    expect((out.response as FakeResponse).body).toBe("A");
    expect(scope.record).toEqual({ skipWaiting: 1, claim: 1, waitUntil: 2, respondWith: 1 });
  });

  it("fakeFetch answers from a table and rejects for an unknown address", async () => {
    const f = fakeFetch({ "/a": { body: "A", status: 200 } });
    expect(((await f("/a")) as FakeResponse).body).toBe("A");
    await expect(f("/nope")).rejects.toThrow();
    f.offline = true;
    await expect(f("/a")).rejects.toThrow();
  });

  it("fakeGit answers from a table and returns code 1 for an unknown call", () => {
    const git = fakeGit({ "log -1": "abc" });
    expect(git(["log", "-1"])).toEqual({ code: 0, stdout: "abc" });
    expect(git(["status"]).code).toBe(1);
  });

  it("memFiles reads and lists paths", () => {
    const files = memFiles({ "a/b.txt": "x", "c.txt": "y" });
    expect(files.readFile("a/b.txt")).toBe("x");
    expect(files.readFile("none")).toBeNull();
    expect(files.exists("c.txt")).toBe(true);
    expect(files.list("a/")).toEqual(["a/b.txt"]);
  });

  it("FakeServiceWorkerContainer records register calls", async () => {
    const c = new FakeServiceWorkerContainer();
    await c.register("/s.js", { scope: "/" });
    expect(c.calls).toEqual([{ url: "/s.js", options: { scope: "/" } }]);
  });
});
