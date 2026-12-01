import { CURRENT_VERSION, type ReceiptDocument } from "@tickertape/core";
import fc from "fast-check";
import { afterAll, describe, expect, test } from "vitest";
import { GENERIC_58MM, MUNBYN_ITPP047 } from "../src/index.js";
import { createFakeClock } from "./fake-clock.js";
import { printDocument } from "./screen-helpers.js";

// Feature: browser-printing, Property 31: A 1,250 word story feeds in a few seconds
// Validates: Requirements 4.4, 20.1
//
// If this test fails, do not change 2400 and do not change this test. Report the measured seconds
// for both profiles.

/** A small seeded generator (mulberry32), so a failing story can be made again from its seed. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A story of exactly `words` words: words of 3 to 9 letters, sentences of 5 to 20 words, paragraphs of 3 to 8 sentences. */
export function makeStory(seed: number, words = 1250): string[] {
  const random = seeded(seed);
  const between = (low: number, high: number): number => low + Math.floor(random() * (high - low + 1));
  const paragraphs: string[] = [];
  let left = words;
  while (left > 0) {
    const sentences: string[] = [];
    for (let s = between(3, 8); s > 0 && left > 0; s--) {
      const count = Math.min(left, between(5, 20));
      const list: string[] = [];
      for (let w = 0; w < count; w++) {
        let word = "";
        for (let l = between(3, 9); l > 0; l--) word += String.fromCharCode(97 + Math.floor(random() * 26));
        list.push(word);
      }
      left -= count;
      list[0] = list[0]!.charAt(0).toUpperCase() + list[0]!.slice(1);
      sentences.push(`${list.join(" ")}.`);
    }
    paragraphs.push(sentences.join(" "));
  }
  return paragraphs;
}

const storyDocument = (paragraphs: string[]): ReceiptDocument =>
  ({
    version: CURRENT_VERSION,
    parts: paragraphs.flatMap((text) => [{ name: "textLine", text: [{ text, bold: false }] }, { name: "blankLine" }]),
  }) as unknown as ReceiptDocument;

const measured: Record<string, { rows: number; seconds: number; seed: number }[]> = {};

/** The most rows any story rendered to, and the seed that made it. */
const MAX_ROWS = 9600;

afterAll(() => {
  for (const [name, list] of Object.entries(measured)) {
    const rows = list.map((m) => m.rows);
    const seconds = list.map((m) => m.seconds);
    console.info(
      `Property 31 measured, ${name}: ${list.length} stories, rows ${Math.min(...rows)} to ${Math.max(...rows)}, seconds ${Math.min(...seconds).toFixed(2)} to ${Math.max(...seconds).toFixed(2)}, tallest story seed ${list.reduce((a, b) => (b.rows > a.rows ? b : a)).seed}`,
    );
  }
});

describe("Property 31: A 1,250 word story feeds in a few seconds", () => {
  test("both defaults are 2400", () => {
    expect(MUNBYN_ITPP047.web.feedDotsPerSecond).toBe(2400);
    expect(GENERIC_58MM.web.feedDotsPerSecond).toBe(2400);
  });

  test("the story has 1,250 words", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 31 }), (seed) => {
        const story = makeStory(seed);
        expect(story.join(" ").split(/\s+/)).toHaveLength(1250);
      }),
      { numRuns: 100 },
    );
  });

  for (const profile of [MUNBYN_ITPP047, GENERIC_58MM]) {
    test(`${profile.name} at ${profile.printer.printHeadWidth} dots feeds a 1,250 word story in 4 seconds or less`, async () => {
      await fc.assert(
        fc.asyncProperty(fc.integer({ min: 0, max: 2 ** 31 }), async (seed) => {
          const clock = createFakeClock();
          const printed = await printDocument({ document: storyDocument(makeStory(seed)), profile, clock });
          expect(printed.state.kind).toBe("done");
          const height = printed.bitmap.height;
          const seconds = clock.totalMs() / 1000;
          const dotsPerSecond = profile.web.feedDotsPerSecond;
          (measured[profile.name] ??= []).push({ rows: height, seconds, seed });
          expect(height, `story seed ${seed} rendered ${height} rows, over ${MAX_ROWS}`).toBeLessThanOrEqual(MAX_ROWS);
          expect(Math.abs(seconds - height / dotsPerSecond)).toBeLessThanOrEqual(16 / dotsPerSecond);
          expect(seconds).toBeLessThanOrEqual(4);
        }),
        { numRuns: 100 },
      );
    }, 120_000);
  }
});
