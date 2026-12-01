import { describe, expect, it } from "vitest";
import { appBase } from "../src/paths.js";
import { registerWorker } from "../src/register.js";
import { FakeServiceWorkerContainer } from "./fakes/index.js";

describe("registerWorker examples", () => {
  it("returns a failure for a browser with no service worker", async () => {
    expect((await registerWorker("paper", {})).ok).toBe(false);
  });

  it("registers the stories worker with the stories scope", async () => {
    const container = new FakeServiceWorkerContainer();
    await registerWorker("stories", { serviceWorker: container });
    expect(container.calls).toEqual([{ url: `${appBase("stories")}sw.js`, options: { scope: appBase("stories") } }]);
  });

  it("returns a failure and does not throw when the registration is refused", async () => {
    const refusing = { register: async () => Promise.reject(new Error("no")) };
    expect((await registerWorker("stories", { serviceWorker: refusing })).ok).toBe(false);
  });
});
