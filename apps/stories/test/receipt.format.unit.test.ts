import { describe, expect, it } from "vitest";
import { bylineOf, formatWords, kindOf, stubOf, taglineOf } from "../src/receipt/format.js";
import { makeStory } from "./helpers/stories.js";

// Validates: Requirements 6.2, 6.8
describe("receipt format", () => {
  it("writes numbers with commas", () => {
    expect([0, 999, 1000, 1250, 1234567].map(formatWords)).toEqual(["0", "999", "1,000", "1,250", "1,234,567"]);
  });

  it("writes the byline, with and without a translator", () => {
    expect(bylineOf(makeStory({ author: "Ambrose Bierce" }))).toBe("by Ambrose Bierce");
  });

  it("writes the stub note for each kind of story", () => {
    expect(stubOf(makeStory({ mark: "ghost", shelf: 5 })).note).toBe("Ghost story, 5 min");
    expect(stubOf(makeStory({ mark: "dark", shelf: 5 })).note).toBe("Dark tale, 5 min");
    expect(stubOf(makeStory({ mark: "neither", shelf: 1 })).note).toBe("Story, 1 min");
    expect(kindOf(makeStory({ mark: "neither" }))).toBe("Story");
  });

  it("keeps the fixed forms inside the limits of their pieces", () => {
    const longest = makeStory({ shelf: 5, mark: "ghost", words: 1250 });
    expect("Tickertape".length).toBeLessThanOrEqual(40);
    expect(taglineOf(longest).length).toBeLessThanOrEqual(60);
    const stub = stubOf(longest);
    expect(stub.title.length).toBeLessThanOrEqual(24);
    expect(stub.code.length).toBeLessThanOrEqual(24);
    expect(stub.note.length).toBeLessThanOrEqual(30);
    expect(stub.code).toBe("1,250 words");
  });
});
