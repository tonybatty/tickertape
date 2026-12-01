import fc from "fast-check";
import { describe, it } from "vitest";
import { SLUR_LIST } from "../src/data/slurs.js";
import { heldBackReasons } from "../src/held.js";
import { activeStories, reviewIsValid } from "../src/select.js";
import { statusOf, statusReport } from "../src/status.js";
import { dataArbitrary } from "./arbitraries.js";

describe("statusReport", () => {
  it("Property 12: Every story has exactly one status, in the order given", () => {
    // Feature: story-library, Property 12: Every story has exactly one status, in the order given
    fc.assert(
      fc.property(dataArbitrary, (data) => {
        const active = new Set(activeStories(data.records, data.rejections).map((r) => r.id));
        const report = statusReport(data, SLUR_LIST).split("\n");
        for (const record of data.records) {
          const status = statusOf(record, data);
          const rejected = data.rejections.some((r) => r.id === record.id);
          const held = heldBackReasons(record).length > 0;
          const valid = data.reviews.some((r) => r.id === record.id && reviewIsValid(r, record));
          const hasReview = data.reviews.some((r) => r.id === record.id);
          let expected: string;
          if (rejected) expected = "rejected";
          else if (held) expected = "held back";
          else if (record.selection === "reserve" && !active.has(record.id)) expected = "reserve";
          else if (valid) expected = "reviewed";
          else expected = "awaiting review";
          if (status.kind !== expected) return false;
          if (expected === "awaiting review" && hasReview && !status.detail.startsWith("review lapsed")) return false;
          if (expected === "awaiting review" && !hasReview && status.detail !== "") return false;
          if (report.filter((line) => line.startsWith(`${record.id} | `)).length !== 1) return false;
        }
        return true;
      }),
      { numRuns: 100 },
    );
  });
});
