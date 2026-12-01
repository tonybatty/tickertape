import { shortColumns } from "./sizes.js";
import type { ComponentDefinition } from "./types.js";
import { centreIndent, group, line, mark, repeatTo, run } from "./text.js";

/** One row of decoration, set in the middle, to break up a page. */
export const ornament: ComponentDefinition = {
  name: "ornament",
  description: "One row of repeated decoration, set in the middle of the paper.",
  options: [
    {
      name: "length",
      kind: "choice",
      required: false,
      values: ["short", "full"],
      default: "full",
      description: "full fills the width. short is 24 mm on every paper.",
    },
  ],
  skinFields: [{ field: "motif", cells: 3, description: "The decoration, repeated along the row." }],
  widerPaper: {
    behaviour: "fills",
    says: "A full ornament repeats to fill the width. A short one keeps 24 mm on every paper. It is always one row high.",
  },
  build(options, skin, context) {
    const available = options["length"] === "short" ? shortColumns(context) : context.columns;
    const motif = mark(skin, "ornament", "motif");
    const width = Math.floor(available / 3) * 3;
    return group(line([run(repeatTo(motif, width), "heading", skin)], centreIndent(width, context.columns)));
  },
  textOf: () => [],
  sample: {},
};
