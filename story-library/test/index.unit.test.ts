import { describe, expect, it } from "vitest";
import * as library from "../src/index.js";
import type { LoadOptions, Shelf, Story } from "../src/index.js";

// A small use of each exported type, so a missing type fails the typecheck.
const shelf: Shelf = 3;
const options: LoadOptions = { release: false };
const story: Pick<Story, "shelf" | "status" | "editionYear"> | undefined = library.loadStories(options)[0];

describe("src/index.ts", () => {
  it("exports exactly the public names", () => {
    expect(Object.keys(library).sort()).toEqual(
      ["DARK_TARGET", "SHELVES", "SHELF_LIMITS", "SHELF_MINUTES", "SHELF_TARGET", "cleanForPrint", "countWords", "isDark", "loadStories", "reviewOrder", "selectStories", "shelfFor", "shelvesThinOnDark", "shelvesWithoutGhost"].sort(),
    );
  });

  it("has loadStories as a function of one argument", () => {
    expect(typeof library.loadStories).toBe("function");
    expect(library.loadStories.length).toBe(1);
  });

  it("returns stories whose types are the exported ones", () => {
    expect([1, 3, 5]).toContain(shelf);
    expect(story === undefined || [1, 3, 5].includes(story.shelf)).toBe(true);
  });
});
