import type { PartDefinition } from "../definition.js";

/** A paper cut. Takes a style only, and no Priority and no Variants (Requirements 17.3, 19.1; stub-additions 2.1). */
export const cutDefinition = {
  name: "cut",
  description: "A paper cut.",
  isContainer: false,
  allowsPriorityAndVariants: false,
  options: [
    {
      name: "style",
      kind: { kind: "enum", values: ["full", "partial", "tear"] },
      required: false,
      default: "full",
      description:
        "full, partial or tear. full cuts at the end of the receipt. partial cuts partway, only on a printer that can. tear prints a dashed line and no cut.",
    },
  ],
} as const satisfies PartDefinition;
