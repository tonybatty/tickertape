import type { ComponentDefinition } from "./types.js";
import { group, line, mark, repeatTo, run } from "./text.js";

/** A heading with a rule that runs to the edge of the paper. */
export const sectionBar: ComponentDefinition = {
  name: "sectionBar",
  description: "A heading with a rule under it that runs to the edge of the paper.",
  options: [{ name: "title", kind: "text", required: true, min: 1, max: 60, description: "The heading." }],
  skinFields: [{ field: "rule", cells: 1, description: "The character repeated along the rule." }],
  widerPaper: {
    behaviour: "fills",
    says: "The rule fills the whole width. The piece is never taller, and a long title wraps less.",
  },
  build: (options, skin, context) =>
    group(
      line([run(String(options["title"]), "heading", skin)]),
      line([run(repeatTo(mark(skin, "sectionBar", "rule"), context.columns), "heading", skin)]),
    ),
  textOf: (options) => [String(options["title"])],
  sample: { title: "Tonight on the shelf" },
};
