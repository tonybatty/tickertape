import type { Mark, Shelf } from "@tickertape/story-library";
import type { ShownStory } from "../../src/story.js";

let counter = 0;

export function makeStory(overrides: Partial<ShownStory> = {}): ShownStory {
  counter += 1;
  return {
    id: `story-${counter}`,
    title: `Story ${counter}`,
    author: "A. Writer",
    translator: null,
    shelf: 3,
    mark: "dark",
    markReason: "A test story.",
    text: "It was a quiet night in the old house.\n\nNobody heard the clock stop.",
    status: "reviewed",
    editionYear: 1887,
    words: 15,
    ...overrides,
  };
}

/** A small fixed library: shelf 1 has no dark tale, shelf 3 has ghost and dark, shelf 5 has one dark tale. */
export function fixedLibrary(): ShownStory[] {
  const make = (id: string, shelf: Shelf, mark: Mark): ShownStory => makeStory({ id, shelf, mark, title: id });
  return [
    make("a1", 1, "neither"),
    make("a2", 1, "neither"),
    make("b1", 3, "ghost"),
    make("b2", 3, "dark"),
    make("b3", 3, "neither"),
    make("c1", 5, "dark"),
    make("c2", 5, "neither"),
  ];
}
