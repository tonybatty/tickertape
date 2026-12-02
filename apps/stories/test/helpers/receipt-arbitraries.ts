import fc from "fast-check";
import type { ShownStory } from "../../src/story.js";

const word = fc.stringMatching(/^[a-z]{1,12}$/);
const sentenceWords = fc.array(word, { minLength: 1, maxLength: 14 }).map((w) => w.join(" ") + ".");
const paragraph = fc.array(sentenceWords, { minLength: 1, maxLength: 8 }).map((s) => s.join(" "));
const opening = fc.constantFrom("", "", "\"", "'", "3 ");
const longParagraph = fc.array(sentenceWords, { minLength: 40, maxLength: 80 }).map((s) => s.join(" "));

/** A printable story: ASCII letters only, with long first paragraphs, quotation marks and digits at the start. */
export const arbReceiptStory: fc.Arbitrary<ShownStory> = fc
  .record({
    first: fc.oneof(paragraph, longParagraph),
    open: opening,
    later: fc.array(paragraph, { maxLength: 4 }),
    title: fc.array(word, { minLength: 1, maxLength: 12 }).map((w) => w.join(" ")),
    author: fc.array(word, { minLength: 1, maxLength: 4 }).map((w) => w.join(" ")),
    translator: fc.option(fc.array(word, { minLength: 1, maxLength: 3 }).map((w) => w.join(" ")), { nil: null }),
    shelf: fc.constantFrom(1 as const, 3 as const, 5 as const),
    mark: fc.constantFrom("ghost" as const, "dark" as const, "neither" as const),
    status: fc.constantFrom("reviewed" as const, "awaiting-review" as const),
    words: fc.integer({ min: 1, max: 1250 }),
  })
  .map(
    (r): ShownStory => ({
      id: "arb",
      title: r.title,
      author: r.author,
      translator: r.translator,
      shelf: r.shelf,
      mark: r.mark,
      markReason: "test",
      text: [r.open + r.first, ...r.later].join("\n\n"),
      status: r.status,
      editionYear: 1900,
      words: r.words,
    }),
  );
