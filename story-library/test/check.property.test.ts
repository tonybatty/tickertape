import fc from "fast-check";
import { describe, it } from "vitest";
import { checkLibrary } from "../src/check.js";
import type { SlurList } from "../src/data/slurs.js";
import { selectStories } from "../src/select.js";
import type { Rejection, Review, StoryRecord } from "../src/types.js";
import { SHELVES } from "../src/words.js";
import { dataArbitrary, type ArbData } from "./arbitraries.js";
import { fakeHash, textOfWords } from "./fakes/records.js";

const font: ReadonlySet<string> = new Set([..."abcdefghijklmnopqrstuvwxyz0123456789 .,"]);
const read: SlurList = { reviewedBy: "Tony", reviewedOn: "2026-12-02", terms: [], exceptions: [] };
const options = (release: boolean) => ({ release, font, sha256: fakeHash });

function sound(data: ArbData): ArbData {
  const ids = new Set(data.records.map((r) => r.id));
  return {
    records: data.records,
    reviews: data.reviews.filter((r) => ids.has(r.id)),
    rejections: data.rejections.filter((r) => ids.has(r.id)),
  };
}

const withText = (r: StoryRecord, text: string): StoryRecord => ({ ...r, text, textHash: fakeHash(text) });

describe("checkLibrary", () => {
  it("Property 13: The check names every empty shelf", () => {
    // Feature: story-library, Property 13: The check names every empty shelf
    fc.assert(
      fc.property(dataArbitrary, (data) => {
        const result = checkLibrary(data, read, options(true));
        const released = selectStories(data, { release: true });
        const empty = SHELVES.filter((s) => !released.some((x) => x.shelf === s));
        const named = result.problems.flatMap((p) => {
          const m = /^Shelf (\d) \(/.exec(p);
          return m === null ? [] : [Number(m[1])];
        });
        return (
          JSON.stringify(named) === JSON.stringify(empty) &&
          JSON.stringify(result.emptyShelves) === JSON.stringify(empty) &&
          (empty.length > 0 ? result.exitCode === 1 : true)
        );
      }),
      { numRuns: 100 },
    );
  });

  it("Property 14: The check fails for each broken rule and says which", () => {
    // Feature: story-library, Property 14: The check fails for each broken rule and says which
    const breaks: { name: string; apply: (d: ArbData, r: StoryRecord, at: number) => { data: ArbData; slurs: SlurList; names: string } }[] = [
      { name: "hash", apply: (d, r, at) => ({ data: replace(d, at, { ...r, textHash: fakeHash("another") }), slurs: read, names: r.id }) },
      { name: "too long", apply: (d, r, at) => ({ data: replace(d, at, withText(r, textOfWords(1251, "big"))), slurs: read, names: r.id }) },
      { name: "empty ghost line", apply: (d, r, at) => ({ data: replace(d, at, { ...r, ghostReason: "" }), slurs: read, names: r.id }) },
      { name: "two-line ghost line", apply: (d, r, at) => ({ data: replace(d, at, { ...r, ghostReason: "a\nb" }), slurs: read, names: r.id }) },
      { name: "long ghost line", apply: (d, r, at) => ({ data: replace(d, at, { ...r, ghostReason: "x".repeat(201) }), slurs: read, names: r.id }) },
      { name: "duplicate id", apply: (d, r) => ({ data: { ...d, records: [...d.records, { ...r }] }, slurs: read, names: r.id }) },
      { name: "unknown review", apply: (d) => ({ data: { ...d, reviews: [...d.reviews, unknownReview()] }, slurs: read, names: "no-such-story" }) },
      { name: "unknown rejection", apply: (d) => ({ data: { ...d, rejections: [...d.rejections, unknownRejection()] }, slurs: read, names: "no-such-story" }) },
      { name: "wrong unprintable list", apply: (d, r, at) => ({ data: replace(d, at, { ...r, unprintable: ["U+2603"] }), slurs: read, names: r.id }) },
      { name: "screening hit", apply: (d, r, at) => ({ data: replace(d, at, withText(r, `${r.text} zzorp`)), slurs: { ...read, terms: ["zzorp"] }, names: r.id }) },
    ];
    fc.assert(
      fc.property(dataArbitrary.filter((d) => d.records.length > 0), fc.nat(), fc.constantFrom(...breaks), (raw, at, brk) => {
        const data = sound(raw);
        const index = at % data.records.length;
        if (checkLibrary(data, read, options(false)).exitCode !== 0) return false;
        const broken = brk.apply(data, data.records[index] as StoryRecord, index);
        const result = checkLibrary(broken.data, broken.slurs, options(false));
        return result.exitCode === 1 && result.problems.length === 1 && (result.problems[0] as string).includes(broken.names);
      }),
      { numRuns: 100 },
    );
  });

  it("Property 14: held-back and awaiting stories alone give exit code 0 with notices", () => {
    // Feature: story-library, Property 14: The check fails for each broken rule and says which
    fc.assert(
      fc.property(dataArbitrary, (raw) => {
        const result = checkLibrary(sound(raw), read, options(false));
        return result.exitCode === 0 && result.problems.length === 0;
      }),
      { numRuns: 100 },
    );
  });
});

function replace(d: ArbData, at: number, record: StoryRecord): ArbData {
  return { ...d, records: d.records.map((r, i) => (i === at ? record : r)) };
}
function unknownReview(): Review {
  return { id: "no-such-story", reviewer: "Tony", date: "2026-12-02", textHash: fakeHash("x"), ghost: false, ghostReason: "No." };
}
function unknownRejection(): Rejection {
  return { id: "no-such-story", reviewer: "Tony", date: "2026-12-02", reason: "No." };
}
