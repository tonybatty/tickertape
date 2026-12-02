import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { servePages } from "../src/pages-server.js";

// Feature: prove-apps. Property 2: pages-like serving (Requirements 1.3 and 4.2).

const BASE = "/tickertape/";
let root = "";
let server: { origin: string; close(): Promise<void> };

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), "prove-server-"));
  mkdirSync(join(root, "stories", "assets"), { recursive: true });
  writeFileSync(join(root, "index.html"), "<p>site</p>");
  writeFileSync(join(root, "404.html"), "<p>not found page</p>");
  writeFileSync(join(root, "stories", "index.html"), "<p>stories</p>");
  writeFileSync(join(root, "stories", "assets", "a.js"), "export {};");
  server = await servePages(root, BASE);
});

afterAll(async () => {
  await server?.close();
  rmSync(root, { recursive: true, force: true });
});

const get = (path: string): Promise<Response> => fetch(server.origin + path, { redirect: "manual" });

describe("Property 2: pages-like serving", () => {
  it("gives a folder address its index.html and a file its content type", async () => {
    expect(await (await get("/tickertape/")).text()).toBe("<p>site</p>");
    expect(await (await get("/tickertape/stories/")).text()).toBe("<p>stories</p>");
    const js = await get("/tickertape/stories/assets/a.js");
    expect(js.status).toBe(200);
    expect(js.headers.get("content-type")).toContain("javascript");
  });

  it("sends a folder address with no slash to the address with one", async () => {
    const res = await get("/tickertape/stories");
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("/tickertape/stories/");
  });

  it("sends the base with no slash to the base", async () => {
    const res = await get("/tickertape");
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("/tickertape/");
  });

  it.each(["/tickertape/nope", "/tickertape/stories/nope/deeper/still", "/tickertape/stories/assets/", "/elsewhere/", "/", "/tickertape/../etc/passwd"])(
    "answers 404 with the 404 page for %s",
    async (path) => {
      const res = await get(path);
      expect(res.status).toBe(404);
      expect(await res.text()).toBe("<p>not found page</p>");
    },
  );
});
