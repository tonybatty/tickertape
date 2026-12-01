import { indentOption, type PartDefinition } from "../definition.js";

/** Inclusive bounds of a bar `value` (design.md, Requirement 5.3). */
export const BAR_MIN = -1_000_000_000;
export const BAR_MAX = 1_000_000_000;

/** A horizontal bar whose value may be negative (Requirements 5.1, 17.1). */
export const barDefinition = {
  name: "bar",
  description: "A bar showing a finite numeric value, which may be negative.",
  isContainer: false,
  allowsPriorityAndVariants: true,
  options: [
    {
      name: "value",
      kind: { kind: "number", min: BAR_MIN, max: BAR_MAX, allowNegative: true },
      required: true,
      description: "The bar value, a finite number within the declared range.",
    },
    indentOption,
  ],
} as const satisfies PartDefinition;
