import type { ComponentDefinition } from "./types.js";
import { cells, centreIndent, group, line, mark, repeatTo, run } from "./text.js";

/** The name of a paper, between an ornament row and a heavy rule. */
export const masthead: ComponentDefinition = {
  name: "masthead",
  description: "The name of a paper: an ornament row, the title, an optional tagline, a heavy rule and a blank row.",
  options: [
    { name: "title", kind: "text", required: true, min: 1, max: 40, description: "The name of the paper." },
    { name: "tagline", kind: "text", required: false, min: 1, max: 60, description: "A line under the name." },
  ],
  skinFields: [
    { field: "motif", cells: 3, description: "The ornament repeated along the top row." },
    { field: "rule", cells: 1, description: "The character repeated along the heavy rule." },
  ],
  widerPaper: {
    behaviour: "fills",
    says: "The ornament row and the rule fill the whole width. The height stays the same, or shrinks if text that wrapped now fits.",
  },
  build(options, skin, context) {
    const { columns } = context;
    const title = String(options["title"]);
    const tagline = options["tagline"] === undefined ? undefined : String(options["tagline"]);
    const centred = (text: string) => (cells(text) <= columns ? centreIndent(cells(text), columns) : 0);
    return group(
      line([run(repeatTo(mark(skin, "masthead", "motif"), columns), "heading", skin)]),
      line([run(title, "title", skin)], centred(title)),
      ...(tagline === undefined ? [] : [line([run(tagline, "body", skin)], centred(tagline))]),
      line([run(repeatTo(mark(skin, "masthead", "rule"), columns), "title", skin)]),
      { name: "blankLine" },
    );
  },
  textOf: (options) => [String(options["title"]), ...(options["tagline"] === undefined ? [] : [String(options["tagline"])])],
  sample: { title: "The Evening Post", tagline: "Printed fresh for you" },
};
