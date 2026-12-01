import type { PartDefinition } from "../definition.js";

/** A paper cut. Takes no options, no Priority and no Variants (Requirements 17.3, 19.1). */
export const cutDefinition = {
  name: "cut",
  description: "A paper cut.",
  isContainer: false,
  allowsPriorityAndVariants: false,
  options: [],
} as const satisfies PartDefinition;
