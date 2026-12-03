import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { viteSettings } from "../src/paths.js";
import { isReleaseBuild, storiesForBuild } from "../src/release.js";

const env = fc.dictionary(fc.stringMatching(/^[A-Z_]{1,12}$/), fc.string(), { maxKeys: 5 });

describe("release mode", () => {
  // Feature: deploy-workflow, Property 19: Only a release build is a release build
  it("Property 19: isReleaseBuild is true if and only if TICKERTAPE_RELEASE is exactly 1", () => {
    fc.assert(
      fc.property(env, fc.option(fc.string(), { nil: undefined }), (e, value) => {
        const withValue = value === undefined ? e : { ...e, TICKERTAPE_RELEASE: value };
        expect(isReleaseBuild(withValue)).toBe(withValue["TICKERTAPE_RELEASE"] === "1");
      }),
      { numRuns: 200 },
    );
  });

  // Feature: deploy-workflow, Property 19: Only a release build is a release build
  it("Property 19: storiesForBuild calls loadStories once with the flag and returns its answer", () => {
    fc.assert(
      fc.property(env, fc.array(fc.string()), (e, answer) => {
        const calls: Array<{ release: boolean }> = [];
        const out = storiesForBuild(e, (options) => {
          calls.push(options);
          return answer;
        });
        expect(calls).toEqual([{ release: e["TICKERTAPE_RELEASE"] === "1" }]);
        expect(out).toBe(answer);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: deploy-workflow, Property 19: Only a release build is a release build
  it("Property 19: viteSettings carries the same flag in its define", () => {
    fc.assert(
      fc.property(fc.boolean(), (flag) => {
        expect(viteSettings("stories", "Build 3f9a2c1, 1 December 2026", flag).define.__TICKERTAPE_RELEASE__).toBe(flag);
      }),
      { numRuns: 100 },
    );
  });
});
