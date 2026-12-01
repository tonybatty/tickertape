import type { ComponentDefinition } from "./types.js";
import { cells, group, line, mark, repeatTo, run } from "./text.js";

/** A label and a value joined by a line of leader dots. */
export const field: ComponentDefinition = {
  name: "field",
  description: "A label and a value joined by a line of leader characters, so the eye can follow across the row.",
  options: [
    { name: "label", kind: "text", required: true, min: 1, max: 60, description: "The label, at the left." },
    { name: "value", kind: "text", required: true, min: 1, max: 30, description: "The value, at the right edge." },
  ],
  skinFields: [{ field: "leader", cells: 1, description: "The character repeated between the label and the value." }],
  widerPaper: {
    behaviour: "fills",
    says: "The leader grows to fill the width. A field that did not fit on one row can fit on wider paper, so it is never taller.",
  },
  build(options, skin, context) {
    const label = String(options["label"]);
    const value = String(options["value"]);
    const { columns } = context;
    // The label, a space, at least two leader cells, a space and the value.
    if (cells(label) + cells(value) + 4 <= columns) {
      const leader = repeatTo(mark(skin, "field", "leader"), columns - cells(label) - cells(value) - 2);
      return group(
        line([run(label, "body", skin), run(" ", "body", skin), run(leader, "body", skin), run(" ", "body", skin), run(value, "heading", skin)]),
      );
    }
    const indent = cells(value) < columns ? columns - cells(value) : 0;
    return group(line([run(label, "body", skin)]), line([run(value, "heading", skin)], indent));
  },
  textOf: (options) => [String(options["label"]), String(options["value"])],
  sample: { label: "Tea", value: "2.40" },
};
