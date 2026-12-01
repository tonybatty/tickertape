import fc from "fast-check";
import { expect, test } from "vitest";
import { defineSkin } from "../../src/components/skin.js";
import { cells } from "../../src/components/text.js";
import type { ComponentDefinition, Skin } from "../../src/components/types.js";
import { frameFake, goodFake } from "./fakes.js";

const second: ComponentDefinition = {
  ...goodFake,
  name: "second",
  skinFields: [{ field: "rule", cells: 3, description: "A rule." }],
};
const definitions = [frameFake, second];
const fields = definitions.flatMap((d) => d.skinFields.map((f) => ({ piece: d.name, ...f })));

const base: Skin = {
  id: "demo",
  label: "Demo",
  roles: { title: { bold: true, upper: false }, heading: { bold: true, upper: false }, body: { bold: false, upper: false } },
  marks: { frame: { open: "[ ", close: "]" }, second: { rule: "-*-" } },
};

const withMark = (piece: string, field: string, value: string | undefined): Skin => {
  const marks = structuredClone(base.marks);
  if (value === undefined) delete marks[piece]![field];
  else marks[piece]![field] = value;
  return { ...base, marks };
};

const printable = fc.string({ unit: fc.constantFrom(..."abcXYZ09-=*#~.+<>/\\^"), minLength: 0, maxLength: 8 });
const fieldArbitrary = fc.constantFrom(...fields);

test("the base skin is accepted", () => {
  expect(defineSkin(base, definitions).ok).toBe(true);
});

// Feature: component-library, Property 8: A skin that changes a column count is refused
test("Property 8: a Mark of a different length is refused, naming the skin, the piece and the field", () => {
  fc.assert(
    fc.property(fieldArbitrary, printable, (field, value) => {
      fc.pre(cells(value) !== field.cells);
      const result = defineSkin(withMark(field.piece, field.field, value), definitions);
      expect(result.ok).toBe(false);
      if (result.ok) return;
      const error = result.errors.find((e) => e.piece === field.piece && e.field === field.field);
      expect(error).toBeDefined();
      expect(error!.skin).toBe("demo");
      expect(error!.message).toContain("demo");
      expect(error!.message).toContain(field.piece);
      expect(error!.message).toContain(field.field);
    }),
    { numRuns: 100 },
  );
});

test("Property 8: a removed Mark is refused", () => {
  fc.assert(
    fc.property(fieldArbitrary, (field) => {
      const result = defineSkin(withMark(field.piece, field.field, undefined), definitions);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.some((e) => e.piece === field.piece && e.field === field.field)).toBe(true);
    }),
    { numRuns: 100 },
  );
});

test("Property 8: a character outside both faces is refused, naming the character", () => {
  fc.assert(
    fc.property(fieldArbitrary, fc.constantFrom("\u2603", "\u6F22", "\u{1F47B}", "\n", "\u200B"), (field, bad) => {
      const value = bad + "a".repeat(field.cells - 1);
      const result = defineSkin(withMark(field.piece, field.field, value), definitions);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.some((e) => e.field === field.field && e.message.includes(bad === "\n" ? "\n" : bad))).toBe(true);
    }),
    { numRuns: 100 },
  );
});

test("Property 8: a same-length printable replacement stays accepted", () => {
  fc.assert(
    fc.property(fieldArbitrary, fc.string({ unit: fc.constantFrom(..."abcXYZ09-=*#~.+<>/\\^\u2610\u2713"), minLength: 1, maxLength: 1 }), (field, unit) => {
      const result = defineSkin(withMark(field.piece, field.field, unit.repeat(field.cells)), definitions);
      expect(result.ok).toBe(true);
    }),
    { numRuns: 100 },
  );
});

test("Property 8: every error is returned, not only the first", () => {
  const marks = { frame: { open: "x", close: "yy" }, second: { rule: "" } };
  const result = defineSkin({ ...base, marks }, definitions);
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.errors.map((e) => `${e.piece}.${e.field}`).sort()).toEqual(["frame.close", "frame.open", "second.rule"]);
});
