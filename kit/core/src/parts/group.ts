import { indentOption, type PartDefinition } from "../definition.js";

/** A container of child Parts (Requirements 1.5, 10.2, 17.1). */
export const groupDefinition = {
  name: "group",
  description: "A container that holds one or more child Parts.",
  isContainer: true,
  requiresNonEmptyChildren: true,
  allowsPriorityAndVariants: true,
  options: [
    {
      name: "children",
      kind: { kind: "children" },
      required: true,
      description: "The child Parts. Must hold at least one.",
    },
    indentOption,
  ],
} as const satisfies PartDefinition;
