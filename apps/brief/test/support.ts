import { PROFILE_58MM, PROFILE_80MM, type DeviceProfile } from "@tickertape/core";
import fc from "fast-check";
import { CITIES } from "../src/receipt/cities.js";
import { addDays } from "../src/receipt/date.js";
import { BUDGET_CHOICES } from "../src/receipt/store.js";
import type { PaperInput } from "../src/receipt/types.js";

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
  nowMs: 0,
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
  })
  .map((r) =>
    baseInput({
      date: addDays("2000-01-01", r.offset),
      place: r.place,
      todos: r.todos,
      note: r.note,
      storiesAddress: r.address,
      budgetCm: r.budgetCm,
      partialCut: r.partialCut,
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
