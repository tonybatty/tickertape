import fc from "fast-check";
import { describe, it } from "vitest";
import { NO_TERMINAL_MESSAGE } from "../src/commands/io.js";
import { runReject } from "../src/commands/reject.js";
import { fakeIo } from "./fakes/io.js";
import { fakeRecord } from "./fakes/records.js";

const record = fakeRecord({ id: "grimm-mr-korbes" });

describe("runReject refuses", () => {
  it("Property 21: The commands refuse without a terminal (reject)", async () => {
    // Feature: story-library, Property 21: The commands refuse without a terminal
    await fc.assert(
      fc.asyncProperty(fc.string({ maxLength: 20 }), fc.array(fc.string({ maxLength: 10 }), { maxLength: 3 }), async (id, answers) => {
        const io = fakeIo({ isTTY: false, answers, data: { records: [record] } });
        const code = await runReject([id], io);
        return code === 1 && io.written.size === 0 && io.printed.includes(NO_TERMINAL_MESSAGE) && io.asked.length === 0;
      }),
      { numRuns: 100 },
    );
  });

  it("Property 21: three empty reasons write nothing", async () => {
    // Feature: story-library, Property 21: The commands refuse without a terminal
    await fc.assert(
      fc.asyncProperty(fc.array(fc.constantFrom("", " ", "\t  "), { minLength: 3, maxLength: 3 }), async (answers) => {
        const io = fakeIo({ isTTY: true, answers, data: { records: [record] } });
        const code = await runReject(["grimm-mr-korbes"], io);
        return code === 1 && io.written.size === 0 && io.asked.length === 3;
      }),
      { numRuns: 100 },
    );
  });
});
