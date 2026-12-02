import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkLibrary } from "../src/check.js";
import { SLUR_LIST } from "../src/data/slurs.js";
import { activeStories, selectStories, shelfOf, shelvesThinOnDark, shelvesWithoutGhost } from "../src/select.js";
import { shelfReport } from "../src/shelves.js";
import { shelfName, statusReport } from "../src/status.js";
import { DARK_TARGET, SHELF_TARGET, SHELVES } from "../src/words.js";
import { dataArbitrary } from "./arbitraries.js";
import { fakeHash } from "./fakes/records.js";

const font: ReadonlySet<string> = new Set([..."abcdefghijklmnopqrstuvwxyz0123456789 .,"]);

describe("the reports", () => {
  it("Property 8: The reports name every thin shelf", () => {
    // Feature: dark-tales, Property 8: The reports name every thin shelf
    fc.assert(
      fc.property(dataArbitrary, (data) => {
        const active = activeStories(data.records, data.rejections).flatMap((r) => {
          const shelf = shelfOf(r);
          return shelf === null ? [] : [{ shelf, mark: r.mark }];
        });
        const noGhost = shelvesWithoutGhost(active);
        const thinDark = shelvesThinOnDark(active);
        const status = statusReport(data, SLUR_LIST);
        const shelves = shelfReport(data, SLUR_LIST);
        for (const shelf of SHELVES) {
          const name = shelfName(shelf);
          if (status.includes(`${name} has no ghost story.`) !== noGhost.includes(shelf)) return false;
          const darkLine = new RegExp(`${name.replace(/[()]/g, "\\$&")} has \\d+ dark tales?, ${DARK_TARGET} wanted\\.`);
          if (darkLine.test(status) !== thinDark.includes(shelf)) return false;
          const n = active.filter((a) => a.shelf === shelf).length;
          if (status.includes(`${name} is thin:`) !== n < SHELF_TARGET) return false;
        }
        const thinLines = shelves.split("\n").filter((l) => l.startsWith("  Thin on dark tales:")).length;
        if (thinLines !== thinDark.length) return false;
        const noGhostLines = shelves.split("\n").filter((l) => l.includes("no ghost story on this shelf")).length;
        if (noGhostLines !== noGhost.length) return false;

        // The release check gives the same facts as notices and never as problems.
        const result = checkLibrary(data, SLUR_LIST, { release: true, font, sha256: fakeHash });
        const released = result.notices.filter((n) => n.includes("in the release build"));
        if (released.some((n) => result.problems.includes(n))) return false;
        // The notices name exactly the shelves the two helpers name, for the stories of the release build.
        const inRelease = selectStories(data, { release: true });
        const namedNoGhost = SHELVES.filter((shelf) => released.includes(`${shelfName(shelf)} has no ghost story in the release build.`));
        const namedThin = SHELVES.filter((shelf) =>
          released.some((n) => n.startsWith(`${shelfName(shelf)} has `) && new RegExp(`has \\d+ dark tales?, ${DARK_TARGET} wanted in the release build\\.$|has \\d+ dark tales? in the release build, ${DARK_TARGET} wanted\\.$`).test(n)),
        );
        if (JSON.stringify(namedNoGhost) !== JSON.stringify(shelvesWithoutGhost(inRelease))) return false;
        if (JSON.stringify(namedThin) !== JSON.stringify(shelvesThinOnDark(inRelease))) return false;
        if (released.length !== namedNoGhost.length + namedThin.length) return false;
        return true;
      }),
      { numRuns: 100 },
    );
  });

  it("says that shelf 1 of the real data has no ghost story", async () => {
    const { STORIES } = await import("../src/data/index.js");
    const text = statusReport({ records: STORIES, reviews: [], rejections: [] }, SLUR_LIST);
    expect(text).toContain("Shelf 1 (1 minute) has no ghost story.");
    expect(text).not.toContain("Shelf 3 (3 minutes) has no ghost story.");
    expect(text).not.toContain("Shelf 5 (5 minutes) has no ghost story.");
    expect(text).not.toMatch(/dark tales?, 4 wanted/);
  });
});
