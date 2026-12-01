import { describe, expect, it } from "vitest";
import { isReleaseBuild } from "../src/release.js";

describe("release mode examples", () => {
  it("only the text 1 makes a release build", () => {
    expect(isReleaseBuild({ TICKERTAPE_RELEASE: "1" })).toBe(true);
    for (const value of ["0", "true", "", " 1", "1 ", "01"]) {
      expect(isReleaseBuild({ TICKERTAPE_RELEASE: value }), JSON.stringify(value)).toBe(false);
    }
    expect(isReleaseBuild({})).toBe(false);
  });
});
