import { indentOption, type PartDefinition } from "../definition.js";

/** An ordered or bulleted list of listItem Parts (Requirements 14.4, 14.7, 17.1). */
export const listDefinition = {
  name: "list",
  description: "A list of items, each shown with a bullet or a number.",
  isContainer: false,
  allowsPriorityAndVariants: true,
  options: [
    {
      name: "items",
      kind: { kind: "listItems" },
      required: true,
      description: "The list's listItem Parts. Must hold at least one.",
    },
    {
      name: "markerStyle",
      kind: { kind: "enum", values: ["numbered", "bullet"] },
      required: false,
      default: "bullet",
      description: "Marker shown before each item: `numbered` or `bullet`.",
    },
    indentOption,
  ],
} as const satisfies PartDefinition;
