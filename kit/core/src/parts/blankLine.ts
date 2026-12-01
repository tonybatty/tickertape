import type { PartDefinition } from "../definition.js";

/** An empty line with no content and no indent (Requirement 17.3). */
export const blankLineDefinition = {
  name: "blankLine",
  description: "An empty line.",
  isContainer: false,
  allowsPriorityAndVariants: true,
  options: [],
} as const satisfies PartDefinition;
