import { indentOption, type PartDefinition } from "../definition.js";

/**
 * Cells in rows under columns. Not a container: its cells are Styled_Text, not
 * Parts (Requirements 16.1 to 16.12, 17.1). Column defaults come from design.md.
 */
export const tableDefinition = {
  name: "table",
  description: "A table of Styled_Text cells, with prioritized columns and optional header and footer rows.",
  isContainer: false,
  allowsPriorityAndVariants: true,
  options: [
    {
      name: "columns",
      kind: { kind: "tableColumns", columnDefaults: { priority: 50, minWidth: 1 } },
      required: true,
      description: "The table's columns, each with an optional priority and minimum width.",
    },
    {
      name: "rows",
      kind: { kind: "tableRows" },
      required: true,
      description: "The body rows. Each row is a list of Styled_Text cells.",
    },
    {
      name: "headerRows",
      kind: { kind: "tableRows" },
      required: false,
      description: "Rows shown before the body rows.",
    },
    {
      name: "footerRows",
      kind: { kind: "tableRows" },
      required: false,
      description: "Rows shown after the body rows.",
    },
    {
      name: "gap",
      kind: { kind: "number", min: 0, max: 4, integer: true },
      required: false,
      default: 1,
      description: "Empty cells between neighbouring columns. The drop cap uses 0 so the cap letter touches the word.",
    },
    indentOption,
  ],
} as const satisfies PartDefinition;
