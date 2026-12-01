import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { APP_NAMES } from "../src/names.js";
import { appBase } from "../src/paths.js";
import { registerWorker } from "../src/register.js";
import { FakeServiceWorkerContainer } from "./fakes/index.js";

describe("registerWorker", () => {
  // Feature: deploy-workflow, Property 15: The registration uses the app's scope
  it("Property 15: one register call, with the app's worker address and the app's scope", async () => {
    await fc.assert(
      fc.asyncProperty(fc.constantFrom(...APP_NAMES), async (name) => {
        const container = new FakeServiceWorkerContainer();
        const result = await registerWorker(name, { serviceWorker: container });
        expect(result.ok).toBe(true);
        expect(container.calls).toEqual([{ url: `${appBase(name)}sw.js`, options: { scope: appBase(name) } }]);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: deploy-workflow, Property 15: The registration uses the app's scope
  it("Property 15: with no serviceWorker it returns a failure and does not throw", async () => {
    await fc.assert(
      fc.asyncProperty(fc.constantFrom(...APP_NAMES), async (name) => {
        const result = await registerWorker(name, {});
        expect(result.ok).toBe(false);
      }),
      { numRuns: 100 },
    );
  });
});
