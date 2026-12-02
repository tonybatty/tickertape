import fc from "fast-check";
import { describe, it } from "vitest";
import { heldBackReasons } from "../src/held.js";
import { activeStories, reviewIsValid, selectStories } from "../src/select.js";
import type { Story } from "../src/types.js";
import { dataArbitrary } from "./arbitraries.js";

const RANK = { ghost: 0, dark: 1, neither: 2 } as const;
const markFirst = (a: Story, b: Story): boolean => RANK[a.mark] <= RANK[b.mark];

describe("selectStories", () => {
  it("Property 8: The release build holds only reviewed, active stories", () => {
    // Feature: story-library, Property 8: The release build holds only reviewed, active stories
    fc.assert(
      fc.property(dataArbitrary, (data) => {
        const active = new Set(activeStories(data.records, data.rejections).map((r) => r.id));
        const rejected = new Set(data.rejections.map((r) => r.id));
        return selectStories(data, { release: true }).every((story) => {
          const record = data.records.find((r) => r.id === story.id);
          if (record === undefined) return false;
          return (
            active.has(story.id) &&
            data.reviews.some((rev) => rev.id === story.id && reviewIsValid(rev, record)) &&
            !rejected.has(story.id) &&
            heldBackReasons(record).length === 0 &&
            story.status === "reviewed"
          );
        });
      }),
      { numRuns: 100 },
    );
  });

  it("Property 9: The local build shows the same stories, marked", () => {
    // Feature: story-library, Property 9: The local build shows the same stories, marked
    fc.assert(
      fc.property(dataArbitrary, (data) => {
        const release = selectStories(data, { release: true });
        const local = selectStories(data, { release: false });
        const releaseIds = new Set(release.map((s) => s.id));
        for (const story of release) {
          const same = local.find((s) => s.id === story.id);
          if (same === undefined || JSON.stringify(same) !== JSON.stringify(story)) return false;
        }
        return local
          .filter((s) => !releaseIds.has(s.id))
          .every((s) => {
            const record = data.records.find((r) => r.id === s.id);
            return (
              s.status === "awaiting-review" &&
              record !== undefined &&
              !data.reviews.some((rev) => rev.id === s.id && reviewIsValid(rev, record))
            );
          });
      }),
      { numRuns: 100 },
    );
  });

  it("Property 18: Output is in the same order every time", () => {
    // Feature: story-library, Property 18: Output is in the same order every time
    fc.assert(
      fc.property(dataArbitrary, fc.boolean(), (data, release) => {
        const first = selectStories(data, { release });
        const again = selectStories(data, { release });
        if (JSON.stringify(first) !== JSON.stringify(again)) return false;

        const order = new Map(data.records.map((r) => [r.id, r]));
        for (let i = 1; i < first.length; i += 1) {
          const a = first[i - 1] as Story;
          const b = first[i] as Story;
          if (a.shelf > b.shelf) return false;
          if (a.shelf === b.shelf) {
            if (!markFirst(a, b)) return false;
            if (a.mark === b.mark) {
              const ra = order.get(a.id);
              const rb = order.get(b.id);
              if (ra === undefined || rb === undefined) return false;
              if (ra.selection !== rb.selection && ra.selection !== "first") return false;
              if (ra.selection === rb.selection && ra.order > rb.order) return false;
            }
          }
        }

        // Changing a returned story must not change the next result.
        const baseline = JSON.stringify(selectStories(data, { release }));
        for (const story of first) {
          story.text = "changed";
          story.title = "changed";
        }
        return JSON.stringify(selectStories(data, { release })) === baseline;
      }),
      { numRuns: 100 },
    );
  });
});
