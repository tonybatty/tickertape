import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkRef } from "../src/guard.js";
import { main } from "../scripts/check-ref.js";

describe("ref guard", () => {
  // Feature: deploy-workflow, Property 2: Only master passes the guard
  it("Property 2: any string passes if and only if it is refs/heads/master", () => {
    fc.assert(
      fc.property(fc.string(), (ref) => {
        expect(checkRef(ref).ok).toBe(ref === "refs/heads/master");
      }),
      { numRuns: 200 },
    );
  });

  // Feature: deploy-workflow, Property 2: Only master passes the guard
  it("Property 2: near misses are refused", () => {
    const near = [
      "refs/heads/master2",
      "refs/heads/Master",
      "refs/tags/master",
      "refs/heads/master/x",
      "refs/heads/main",
      "",
      " refs/heads/master",
      "refs/heads/master ",
      "refs/heads/master\n",
    ];
    for (const ref of near) expect(checkRef(ref).ok, JSON.stringify(ref)).toBe(false);
  });

  // Feature: deploy-workflow, Property 2: Only master passes the guard
  it("Property 2: the script returns 0 for master and 1 for anything else", () => {
    expect(main([], { GITHUB_REF: "refs/heads/master" })).toBe(0);
    expect(main([], { GITHUB_REF: "refs/heads/feature/x" })).toBe(1);
    expect(main([], {})).toBe(1);
  });
});
