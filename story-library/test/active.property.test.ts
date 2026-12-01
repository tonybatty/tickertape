import fc from "fast-check";
import { describe, it } from "vitest";
import { heldBackReasons } from "../src/held.js";
import { activeStories, selectStories, shelfOf } from "../src/select.js";
import type { StoryRecord } from "../src/types.js";
import { SHELVES, SHELF_TARGET } from "../src/words.js";
import { dataArbitrary } from "./arbitraries.js";

describe("activeStories", () => {
  it("Property 10: A reserve moves up only when it is needed", () => {
    // Feature: story-library, Property 10: A reserve moves up only when it is needed
    fc.assert(
      fc.property(dataArbitrary, (data) => {
        const rejected = new Set(data.rejections.map((r) => r.id));
        const active = activeStories(data.records, data.rejections);
        for (const shelf of SHELVES) {
          const eligible = data.records.filter(
            (r) => shelfOf(r) === shelf && !rejected.has(r.id) && heldBackReasons(r).length === 0,
          );
          const firsts = eligible.filter((r) => r.selection === "first").sort((a, b) => a.order - b.order);
          const reserves = eligible.filter((r) => r.selection === "reserve").sort((a, b) => a.order - b.order);
          const expected = [...firsts, ...reserves.slice(0, Math.max(0, SHELF_TARGET - firsts.length))].map((r) => r.id).sort();
          const got = active.filter((r) => shelfOf(r) === shelf).map((r) => r.id).sort();
          if (JSON.stringify(got) !== JSON.stringify(expected)) return false;
          if (firsts.length >= SHELF_TARGET && active.some((r) => shelfOf(r) === shelf && r.selection === "reserve")) return false;
        }
        return true;
      }),
      { numRuns: 100 },
    );
  });

  it("Property 10: being unreviewed never promotes a reserve", () => {
    // Feature: story-library, Property 10: A reserve moves up only when it is needed
    fc.assert(
      fc.property(dataArbitrary, (data) => {
        const ids = (reviews: typeof data.reviews): string[] =>
          selectStories({ ...data, reviews }, { release: false }).map((s) => s.id);
        const withReviews = ids(data.reviews);
        const withoutReviews = ids([]);
        return JSON.stringify(withReviews) === JSON.stringify(withoutReviews);
      }),
      { numRuns: 100 },
    );
  });

  it("Property 11: A rejection loses nothing", () => {
    // Feature: story-library, Property 11: A rejection loses nothing
    fc.assert(
      fc.property(dataArbitrary, fc.nat(), (data, at) => {
        if (data.records.length === 0) return true;
        const target = data.records[at % data.records.length] as StoryRecord;
        const before = JSON.stringify(data.records);
        const rejections = [...data.rejections, { id: target.id, reviewer: "Tony", date: "2026-12-02", reason: "No." }];
        const after = { ...data, rejections };
        const unchanged = JSON.stringify(data.records) === before && JSON.stringify(after.records) === before;
        const gone = [true, false].every((release) => !selectStories(after, { release }).some((s) => s.id === target.id));
        const stillThere = data.records.some((r) => r.id === target.id && r.text === target.text);
        return unchanged && gone && stillThere;
      }),
      { numRuns: 100 },
    );
  });
});
