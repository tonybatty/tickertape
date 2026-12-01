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
    {
      name: "size",
      kind: { kind: "number", min: 1, max: 2, integer: true },
      required: false,
      default: 1,
      description: "Text size. 1 is normal. 2 is the same face at double size, about 6 mm tall.",
    },
  ],
} as const satisfies PartDefinition;
