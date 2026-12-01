import fc from "fast-check";
import { describe, it } from "vitest";
import { releaseModuleSource, storyLibraryRelease } from "../scripts/release-plugin.js";
import { serialiseStory } from "../src/store.js";
import { recordArbitrary } from "./arbitraries.js";

describe("release plugin", () => {
  it("Property 22: The release bundle holds no unreviewed text", () => {
    // Feature: story-library, Property 22: The release bundle holds no unreviewed text
    fc.assert(
      fc.property(recordArbitrary, fc.boolean(), (record, kept) => {
        const source = releaseModuleSource(record, kept ? new Set([record.id]) : new Set());
        if (kept) return source === serialiseStory(record) && source.includes(JSON.stringify(record.text));
        const expected = serialiseStory({ ...record, text: "" });
        const sentence = record.text.split(" ").slice(0, 6).join(" ");
        return source === expected && source.includes('  text: "",\n') && !source.includes(sentence);
      }),
      { numRuns: 100 },
    );
  });

  it("Property 22: transform returns null when release is false, and for any module that is not a story file", () => {
    // Feature: story-library, Property 22: The release bundle holds no unreviewed text
    fc.assert(
      fc.property(recordArbitrary, fc.constantFrom("story-library/src/index.ts", "kit/core/src/index.ts", "story-library/src/data/stories.ts", "story-library/src/data/reviews.ts"), (record, other) => {
        const data = { records: [record], reviews: [], rejections: [] };
        const off = storyLibraryRelease({ release: false, data });
        const on = storyLibraryRelease({ release: true, data });
        return (
          off.transform("x", `/repo/story-library/src/data/stories/${record.id}.ts`) === null &&
          on.transform("x", `/repo/${other}`) === null &&
          on.transform("x", "/repo/story-library/src/data/stories/not-a-story.ts") === null
        );
      }),
      { numRuns: 100 },
    );
  });
});
