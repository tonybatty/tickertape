import { describe, expect, it } from "vitest";
import { screenText } from "../src/screen.js";

describe("screenText examples", () => {
  it("matches a term in several forms of the same word", () => {
    expect(screenText("Zzorp", ["zzorp"])).toHaveLength(1);
    expect(screenText("an _zzorp_ here", ["zzorp"])).toHaveLength(1);
    expect(screenText("zzorp\u2014and so on", ["zzorp"])).toHaveLength(1);
  });

  it("does not match a longer word", () => {
    expect(screenText("zzorps", ["zzorp"])).toEqual([]);
    expect(screenText("azzorp", ["zzorp"])).toEqual([]);
  });

  it("reads a curly apostrophe as a straight one", () => {
    expect(screenText("the zzorp\u2019s hat", ["zzorp's"])).toHaveLength(1);
  });

  it("counts the line from 1", () => {
    const hits = screenText("one\ntwo\nthree zzorp\nfour", ["zzorp"]);
    expect(hits).toEqual([{ term: "zzorp", line: 3, word: "zzorp" }]);
  });
});
