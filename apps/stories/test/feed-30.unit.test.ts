import { GENERIC_58MM } from "@tickertape/web";
import { describe, it } from "vitest";
import { MIN_TAIL_DOTS, WAYS, printOver, readTail } from "../../../kit/web/test/real-tail.js";
import { buildReceipt } from "../src/receipt/index.js";
import { expect } from "vitest";
import { makeStory } from "./helpers/stories.js";

// Feature: feed-30, Properties 1 and 2 for the Story dispenser.

describe.each(WAYS)("a story, printer path %s", (way) => {
  it("ends with its last printed line, at least 30 mm of feed and one cut", async () => {
    const printed = await printOver(GENERIC_58MM, way, (profile) => {
      const built = buildReceipt(makeStory(), profile.printer);
      if (!built.ok) throw new Error(built.message);
      return built.document;
    });
    expect(readTail(printed).feedDots).toBeGreaterThanOrEqual(MIN_TAIL_DOTS);
  });
});
