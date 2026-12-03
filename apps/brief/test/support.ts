import { PROFILE_58MM, PROFILE_80MM, type DeviceProfile } from "@tickertape/core";
import fc from "fast-check";
import { CITIES } from "../src/receipt/cities.js";
import { addDays } from "../src/receipt/date.js";
import { BUDGET_CHOICES } from "../src/receipt/store.js";
import type { PaperInput } from "../src/receipt/types.js";
import { FAKE_STORIES } from "./fakes/stories.js";

// Shared test helpers: profiles at the three widths, random inputs, and text comparison.

const at = (base: DeviceProfile, dots: number): DeviceProfile => ({
  ...base,
  printer: { ...base.printer, paperWidth: dots, printHeadWidth: dots },
});
export const PROFILES: readonly DeviceProfile[] = [PROFILE_58MM, at(PROFILE_80MM, 512), PROFILE_80MM];

/** Text with white space removed and in lower case, so wrapped lines compare equal. */
export const squash = (text: string): string => text.replace(/\s+/g, "").toLowerCase();

export const todoTextArb = fc.stringMatching(/^[A-Za-z][A-Za-z ]{0,58}[A-Za-z]$/).map((t) => t.replace(/\s+/g, " "));
export const todosArb = fc.array(todoTextArb, { minLength: 0, maxLength: 8 });

export const NOW_MS = Date.UTC(2026, 11, 1, 9, 0);

export const baseInput = (over: Partial<PaperInput> = {}): PaperInput => ({
  date: "2026-12-01",
  place: CITIES[0]!,
  haunt: false,
  todos: ["Phone the dentist", "Buy milk"],
  note: "",
  weather: null,
  news: null,
  stories: [],
  storiesAddress: null,
  budgetCm: 60,
  partialCut: false,
  nowMs: NOW_MS,
  ...over,
});

export const inputArb: fc.Arbitrary<PaperInput> = fc
  .record({
    offset: fc.integer({ min: 0, max: 36000 }),
    place: fc.constantFrom(...CITIES),
    todos: todosArb,
    note: fc.oneof(fc.constant(""), fc.stringMatching(/^[A-Za-z][A-Za-z ,.]{0,80}[a-z.]$/)),
    address: fc.oneof(fc.constant(null), fc.constant("https://example.org/tickertape/stories/")),
    budgetCm: fc.constantFrom(...BUDGET_CHOICES),
    partialCut: fc.boolean(),
    haunt: fc.boolean(),
    weather: fc.option(
      fc.record({
        data: fc.record({
          code: fc.constantFrom(0, 3, 53, 61, 95, 1234),
          highC: fc.integer({ min: -20, max: 40 }),
          lowC: fc.integer({ min: -30, max: 30 }),
          rainPercent: fc.integer({ min: 0, max: 100 }),
          windKmh: fc.integer({ min: 0, max: 120 }),
        }),
        fetchedAtMs: fc.constantFrom(NOW_MS, NOW_MS - 11400000),
      }),
      { nil: null },
    ),
  })
  .chain((r) =>
    fc
      .option(
        fc.record({
          data: fc.record({
            headlines: fc.array(fc.stringMatching(/^[A-Z][a-z]{1,10}( [a-z]{1,10}){0,18}\.$/), { minLength: 1, maxLength: 3 }),
            onThisDay: fc.option(fc.record({ year: fc.integer({ min: 1000, max: 2025 }), text: fc.stringMatching(/^[A-Z][a-z]{1,10}( [a-z]{1,10}){0,12}\.$/) }), {
              nil: null,
            }),
          }),
          fetchedAtMs: fc.constantFrom(NOW_MS, NOW_MS - 2520000),
        }),
        { nil: null },
      )
      .chain((news) => fc.subarray([...FAKE_STORIES]).map((stories) => ({ ...r, news, stories }))),
  )
  .map((r) =>
    baseInput({
      weather: r.weather,
      news: r.news,
      stories: r.stories,
      date: addDays("2000-01-01", r.offset),
      place: r.place,
      todos: r.todos,
      note: r.note,
      storiesAddress: r.address,
      budgetCm: r.budgetCm,
      partialCut: r.partialCut,
      haunt: r.haunt,
    }),
  );

/** Every Part in a document, depth first. */
export function allParts(value: unknown, out: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (Array.isArray(value)) for (const v of value) allParts(v, out);
  else if (typeof value === "object" && value !== null) {
    const v = value as Record<string, unknown>;
    if (typeof v["name"] === "string") out.push(v);
    for (const key of Object.keys(v)) if (key !== "name") allParts(v[key], out);
  }
  return out;
}

/** How often `needle` appears in `haystack`, not counting overlaps. */
export const count = (haystack: string, needle: string): number => (needle === "" ? 0 : haystack.split(needle).length - 1);
