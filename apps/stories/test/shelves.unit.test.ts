import { SHELVES, SHELF_MINUTES } from "@tickertape/story-library";
import { describe, expect, it } from "vitest";
import { SHELF_BUTTONS, SHELF_NUMBERS, nearestShelf } from "../src/shelves.js";

describe("shelves", () => {
  it("picks the nearest shelf, the shorter on a tie", () => {
    expect(nearestShelf(1, [3, 5])).toBe(3);
    expect(nearestShelf(3, [1, 5])).toBe(1);
    expect(nearestShelf(5, [1, 3])).toBe(3);
    expect(nearestShelf(3, [])).toBeNull();
    expect(nearestShelf(3, [3])).toBeNull();
    expect(nearestShelf(1, [1, 5])).toBe(5);
  });

  it("has three buttons in order that match the library", () => {
    expect(SHELF_BUTTONS.map((b) => b.shelf)).toEqual([1, 3, 5]);
    expect(SHELF_NUMBERS).toEqual([...SHELVES]);
    for (const button of SHELF_BUTTONS) expect(button.minutes).toBe(SHELF_MINUTES[button.shelf]);
  });
});
