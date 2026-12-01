import vm from "node:vm";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { APP_NAMES } from "../src/names.js";
import { appBase } from "../src/paths.js";
import { emitWorker } from "../src/worker.js";
import { fakeWorkerScope } from "./fakes/index.js";

const app = fc.constantFrom(...APP_NAMES);
const commit = fc.stringMatching(/^[0-9a-f]{7}$/);
const file = fc.stringMatching(/^[a-z0-9-]{1,8}\.(js|css|html|png)$/);

describe("emitted worker", () => {
  // Feature: deploy-workflow, Property 13: The worker file is self-contained
  it("Property 13: the text runs with only globalThis and self, adds three listeners, and holds the config unchanged", () => {
    fc.assert(
      fc.property(app, commit, fc.array(file, { maxLength: 6 }), (name, c, names) => {
        const base = appBase(name);
        const config = { app: name, base, commit: c, files: names.map((n) => base + n) };
        const text = emitWorker(config);
        expect(/\b(import|require)\b/.test(text)).toBe(false);

        const scope = fakeWorkerScope("https://example.test");
        // A context with nothing in it but `self`. If the text needed anything else, running it would throw.
        const context = vm.createContext({ self: scope });
        vm.runInContext(text, context);
        expect(Object.keys(scope.handlers).sort()).toEqual(["activate", "fetch", "install"]);

        const call = text.slice(text.lastIndexOf("createTickertapeWorker(") + "createTickertapeWorker(".length);
        const json = call.slice(0, call.lastIndexOf(", self);"));
        expect(JSON.parse(json)).toEqual(config);
      }),
      { numRuns: 100 },
    );
  });
});
