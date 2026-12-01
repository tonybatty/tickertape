import type { PartDefinition } from "../definition.js";

/**
 * One entry of a list. Valid only inside a list's `items`, and has no `indent`
 * option (Requirements 14.3, 17.3).
 */
export const listItemDefinition = {
  name: "listItem",
  description: "One entry of a list: styled text, optionally followed by child Parts.",
  isContainer: true,
  allowsPriorityAndVariants: true,
  options: [
    {
      name: "text",
      kind: { kind: "styledText" },
      required: true,
      description: "The styled runs that make up the item's own line.",
    },
    {
      name: "children",
      kind: { kind: "children" },
      required: false,
      description: "Parts shown under the item's text.",
    },
  ],
} as const satisfies PartDefinition;
