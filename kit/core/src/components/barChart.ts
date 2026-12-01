import { bandColumns } from "./sizes.js";
import type { ComponentDefinition } from "./types.js";
import { group, line, mark, repeatTo, run } from "./text.js";

/** A small chart: a legend table, then one run of bars in the same order, then an axis. */
export const barChart: ComponentDefinition = {
  name: "barChart",
  description: "A few numbers as a table and a run of bars, with no bar longer than 20 mm.",
  options: [
    { name: "title", kind: "text", required: false, min: 1, max: 40, description: "A heading above the chart." },
    {
      name: "items",
      kind: "rows",
      required: true,
      min: 2,
      max: 8,
      description: "The bars, in order.",
      fields: [
        { name: "label", kind: "text", required: true, min: 1, max: 20, description: "What the bar counts." },
        { name: "value", kind: "integer", required: true, min: 0, max: 1_000_000, description: "The number." },
      ],
    },
  ],
  skinFields: [{ field: "axis", cells: 1, description: "The character repeated along the axis under the bars." }],
  widerPaper: {
    behaviour: "fills",
    says: "The title and the table use the width. The bars never get longer than 20 mm, so the chart is never taller.",
  },
  build(options, skin, context) {
    const items = options["items"] as readonly { label: string; value: number }[];
    const title = options["title"] === undefined ? undefined : String(options["title"]);
    const span = bandColumns(context);
    // The indent is what caps a bar: a bar fills the width that is left of it.
    // On paper that is not a whole number of cells wide (512 dots), the dots left over would make a bar
    // longer than 20 mm, so the indent is rounded up until the room left is at most `span` cells.
    const room = span * context.cellWidth;
    const indent = Math.max(0, Math.ceil((context.contentWidth - room) / context.cellWidth));
    return group(
      ...(title === undefined ? [] : [line([run(title, "heading", skin)])]),
      {
        name: "table",
        columns: [
          { priority: 90, minWidth: 1 },
          { priority: 100, minWidth: 1 },
        ],
        rows: items.map((item) => [[run(item.label, "body", skin)], [run(String(item.value), "body", skin)]]),
      },
      // Adjacent bars with the same indent share one scale, so they stay in one run.
      ...items.map((item) => ({ name: "bar" as const, value: item.value, ...(indent > 0 ? { indent } : {}) })),
      line([run(repeatTo(mark(skin, "barChart", "axis"), Math.min(span, context.columns - indent)), "body", skin)], indent),
    );
  },
  textOf: (options) => [
    ...(options["title"] === undefined ? [] : [String(options["title"])]),
    ...(options["items"] as readonly { label: string }[]).map((item) => item.label),
  ],
  sample: {
    title: "Stories this week",
    items: [
      { label: "Mon", value: 4 },
      { label: "Tue", value: 8 },
      { label: "Wed", value: 0 },
      { label: "Thu", value: 6 },
      { label: "Fri", value: 3 },
    ],
  },
};
