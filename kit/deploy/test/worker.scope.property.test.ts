import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { APP_NAMES, type AppName } from "../src/names.js";
import { appBase } from "../src/paths.js";
import { config, ORIGIN, startWorker } from "./worker.helpers.js";

const app = fc.constantFrom(...APP_NAMES);
const origin = fc.constantFrom(ORIGIN, "https://other.test", "http://example.test", "https://example.test:8443");
const piece = fc.constantFrom("tickertape", "stories", "paper", "..", "%2e%2e", "", "x", "stories-x", "paperx", "index.html", ".");
const method = fc.constantFrom("GET", "GET", "GET", "POST", "PUT", "HEAD");
const tail = fc.constantFrom("", "?a=1", "#frag", "?a=1#frag");

describe("worker scope", () => {
  // Feature: deploy-workflow, Property 10: The worker handles only its own path
  it("Property 10: a request is handled if and only if it is a GET, same origin and under the app's base", async () => {
    await fc.assert(
      fc.asyncProperty(
        app,
        origin,
        fc.array(piece, { minLength: 1, maxLength: 6 }),
        tail,
        method,
        fc.constantFrom("navigate", "no-cors"),
        async (name, org, pieces, end, verb, mode) => {
          const scope = startWorker(config(name), { routes: {} });
          const url = `${org}/${pieces.join("/")}${end}`;
          const parsed = new URL(url);
          const expected = verb === "GET" && parsed.origin === ORIGIN && parsed.pathname.startsWith(appBase(name));
          const out = await scope.fireFetch(url, { method: verb, mode });
          expect(out.handled, url).toBe(expected);
          const other: AppName = name === "stories" ? "paper" : "stories";
          if (parsed.pathname.startsWith(appBase(other))) expect(out.handled, url).toBe(false);
        },
      ),
      { numRuns: 300 },
    );
  });

  // Feature: deploy-workflow, Property 10: The worker handles only its own path
  it("Property 10: a path that climbs out of the base is not handled, however the dots are written", async () => {
    const scope = startWorker(config("stories"));
    for (const path of [
      `${appBase("stories")}../${"paper"}/index.html`,
      `${appBase("stories")}%2e%2e/paper/index.html`,
      `${appBase("stories")}%2E%2E/paper/index.html`,
      `${appBase("stories")}./../paper/`,
      `${appBase("stories").slice(0, -1)}-x/index.html`,
    ]) {
      expect((await scope.fireFetch(`${ORIGIN}${path}`)).handled, path).toBe(false);
    }
    expect((await scope.fireFetch(`${ORIGIN}${appBase("stories")}index.html`)).handled).toBe(true);
  });
});
