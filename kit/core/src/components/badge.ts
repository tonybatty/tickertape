import type { ComponentDefinition } from "./types.js";
import { cells, centreIndent, group, line, mark, run } from "./text.js";

/** A short label in a frame. Its size is the same on every paper. */
export const badge: ComponentDefinition = {
  name: "badge",
  description: "A short label between an opening and a closing mark, set at the left, centre or right.",
  options: [
    { name: "text", kind: "text", required: true, min: 1, max: 24, description: "The label." },
    {
      name: "align",
      kind: "choice",
      required: false,
      values: ["left", "centre", "right"],
      default: "left",
      description: "Where the badge sits on the row.",
    },
  ],
  skinFields: [
    { field: "open", cells: 2, description: "The mark before the label." },
    { field: "close", cells: 2, description: "The mark after the label." },
  ],
  widerPaper: {
    behaviour: "keeps-size",
    says: "The badge is the same width and height on every paper. Only its place on the row changes.",
  },
  build(options, skin, context) {
    const text = String(options["text"]);
    const size = cells(text) + 4;
    const align = options["align"] ?? "left";
    const indent = align === "centre" ? centreIndent(size, context.columns) : align === "right" ? Math.max(0, context.columns - size) : 0;
    return group(
      line(
        [run(mark(skin, "badge", "open"), "heading", skin), run(text, "heading", skin), run(mark(skin, "badge", "close"), "heading", skin)],
        indent,
      ),
    );
  },
  textOf: (options) => [String(options["text"])],
  sample: { text: "Ghost story" },
};
