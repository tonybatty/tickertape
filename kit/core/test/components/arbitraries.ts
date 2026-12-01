import fc from "fast-check";
import type { ComponentDefinition, ComponentOption } from "../../src/components/types.js";

const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
const ACCENTED = ["£", "€", "°", "é", "è", "ü", "\u2018", "\u2019", "\u201C", "\u201D", "\u2026"];
/** Characters the faces lack. They turn into a `?` and an `unsupported-character` note. */
const UNSUPPORTED = ["\u2603", "\u6F22", "\u{1F47B}"];

/** A mix of printable ASCII, the accented and quotation characters, and now and then one the faces lack. */
export function textArbitrary(min: number, max: number, supportedOnly = false): fc.Arbitrary<string> {
  const units: { weight: number; arbitrary: fc.Arbitrary<string> }[] = [
    { weight: 20, arbitrary: fc.constantFrom(...ASCII) },
    { weight: 3, arbitrary: fc.constantFrom(...ACCENTED) },
  ];
  if (!supportedOnly) units.push({ weight: 1, arbitrary: fc.constantFrom(...UNSUPPORTED) });
  return fc.string({ unit: fc.oneof(...units), minLength: min, maxLength: max });
}

function valueArbitrary(option: ComponentOption, supportedOnly: boolean): fc.Arbitrary<unknown> {
  switch (option.kind) {
    case "text":
      return textArbitrary(option.min, option.max, supportedOnly);
    case "integer":
      // Small values are likelier, so 0 and ties turn up.
      return fc.oneof(fc.integer({ min: option.min, max: Math.min(option.max, option.min + 10) }), fc.integer({ min: option.min, max: option.max }));
    case "boolean":
      return fc.boolean();
    case "choice":
      return fc.constantFrom(...option.values);
    case "rows":
      return fc.array(recordArbitrary(option.fields, supportedOnly, false), { minLength: option.min, maxLength: option.max });
  }
}

function recordArbitrary(
  fields: readonly ComponentOption[],
  supportedOnly: boolean,
  withPriority: boolean,
): fc.Arbitrary<Record<string, unknown>> {
  const model: Record<string, fc.Arbitrary<unknown>> = {};
  for (const field of fields) model[field.name] = valueArbitrary(field, supportedOnly);
  if (withPriority) model["priority"] = fc.integer({ min: 0, max: 100 });
  const requiredKeys = fields.filter((field) => field.required).map((field) => field.name);
  return fc.record(model, { requiredKeys });
}

/** Valid options, made from the definition alone. `priority` turns up at random. */
export function optionsArbitrary(definition: ComponentDefinition, supportedOnly = false): fc.Arbitrary<Record<string, unknown>> {
  return recordArbitrary(definition.options, supportedOnly, true);
}
