import fc from "fast-check";
import { describe, it } from "vitest";
import { runReview } from "../src/commands/review.js";
import { NO_TERMINAL_MESSAGE } from "../src/commands/io.js";
import { fakeIo } from "./fakes/io.js";
import { fakeRecord } from "./fakes/records.js";

const record = fakeRecord({ id: "grimm-mr-korbes" });

describe("runReview refuses", () => {
  it("Property 21: The commands refuse without a terminal (review)", async () => {
    // Feature: story-library, Property 21: The commands refuse without a terminal
    await fc.assert(
      fc.asyncProperty(fc.string({ maxLength: 20 }), fc.array(fc.string({ maxLength: 10 }), { maxLength: 3 }), async (id, answers) => {
        const io = fakeIo({ isTTY: false, answers, data: { records: [record] } });
        const code = await runReview([id], io);
        return code === 1 && io.written.size === 0 && io.printed.includes(NO_TERMINAL_MESSAGE) && io.asked.length === 0;
      }),
      { numRuns: 100 },
    );
  });

  it("Property 21: an answer that is not exactly yes writes nothing", async () => {
    // Feature: story-library, Property 21: The commands refuse without a terminal
    await fc.assert(
      fc.asyncProperty(fc.oneof(fc.string({ maxLength: 12 }), fc.constantFrom("YES", "Yes", " yes", "yes ", "y", "")), async (answer) => {
        fc.pre(answer !== "yes");
        const io = fakeIo({ isTTY: true, answers: [answer], data: { records: [record] } });
        const code = await runReview(["grimm-mr-korbes"], io);
        return code === 1 && io.written.size === 0;
      }),
      { numRuns: 100 },
    );
  });
});
