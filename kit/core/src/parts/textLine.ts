import { indentOption, type PartDefinition } from "../definition.js";

/** A line of styled text (Requirements 14.2, 17.1). */
export const textLineDefinition = {
  name: "textLine",
  description: "A line of text made of styled runs.",
  isContainer: false,
  allowsPriorityAndVariants: true,
  options: [
    {
      name: "text",
      kind: { kind: "styledText" },
      required: true,
      description: "The styled runs that make up the line.",
    },
    indentOption,
  ],
} as const satisfies PartDefinition;
