import type { ComponentDefinition } from "./types.js";
import { group, line, mark, repeatTo, run } from "./text.js";

/** A note set apart between two rules. */
export const callout: ComponentDefinition = {
  name: "callout",
  description: "A note between two rule rows, with an optional label above the text.",
  options: [
    { name: "text", kind: "text", required: true, min: 1, max: 400, description: "The note." },
    { name: "label", kind: "text", required: false, min: 1, max: 20, description: "A short label above the note." },
  ],
  skinFields: [
    { field: "corner", cells: 1, description: "The mark at each end of a rule row." },
    { field: "rule", cells: 1, description: "The character repeated between the corners." },
  ],
  widerPaper: {
    behaviour: "fills",
    says: "The rule rows fill the whole width, and the text wraps less. It is never taller.",
  },
  build(options, skin, context) {
    const corner = mark(skin, "callout", "corner");
    const rule = () => line([run(corner + repeatTo(mark(skin, "callout", "rule"), Math.max(0, context.columns - 2)) + corner, "heading", skin)]);
    const label = options["label"] === undefined ? undefined : String(options["label"]);
    return group(
      rule(),
      ...(label === undefined ? [] : [line([run(label, "heading", skin)])]),
      line([run(String(options["text"]), "body", skin)], 1),
      rule(),
    );
  },
  textOf: (options) => [...(options["label"] === undefined ? [] : [String(options["label"])]), String(options["text"])],
  sample: { label: "Tip", text: "Tear the paper against the cutter, and it comes away clean." },
};
