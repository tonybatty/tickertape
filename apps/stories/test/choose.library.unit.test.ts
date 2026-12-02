import { loadStories } from "@tickertape/story-library";
import { describe, expect, it } from "vitest";
import { chooseStory, emptyMemory } from "../src/choose.js";
import type { ShownStory } from "../src/story.js";

describe("the real library", () => {
  it("gives a story and no Offer on every shelf with the Dark tales switch on, because every shelf has dark tales in the local build", () => {
    const stories = loadStories({ release: false }).map((s): ShownStory => ({ ...s, words: 1 }));
    for (const shelf of [1, 3, 5] as const) {
      const dark = stories.filter((s) => s.shelf === shelf && s.mark !== "neither").length;
      expect(dark, `The premise changed: shelf ${shelf} no longer has a ghost story or dark tale in the local build.`).toBeGreaterThan(0);
      const out = chooseStory({ stories, shelf, darkTales: true, memory: emptyMemory, random: () => 0.5 });
      expect(out.kind).toBe("story");
    }
  });
});
