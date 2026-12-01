import { stubColumns } from "./sizes.js";
import type { ComponentDefinition } from "./types.js";
import { cells, centreIndent, group, line, mark, repeatTo, run } from "./text.js";

/** A ticket stub that is 58 mm wide on every paper, set in the middle. */
export const stub: ComponentDefinition = {
  name: "stub",
  description: "A tear-off stub between two perforation rows. It is the same size on every paper width.",
  options: [
    { name: "title", kind: "text", required: true, min: 1, max: 24, description: "What the stub is for." },
    { name: "code", kind: "text", required: true, min: 1, max: 24, description: "The code or number on the stub." },
    { name: "note", kind: "text", required: false, min: 1, max: 30, description: "A short note at the bottom." },
  ],
  skinFields: [{ field: "perforation", cells: 2, description: "The mark repeated along the tear line." }],
  widerPaper: {
    behaviour: "keeps-size",
    says: "The stub stays 58 mm wide and the same height, and sits in the middle of wider paper.",
  },
  build(options, skin, context) {
    const width = stubColumns(context);
    const outer = Math.max(0, Math.floor((context.columns - width) / 2));
    const tear = () => line([run(repeatTo(mark(skin, "stub", "perforation"), width), "body", skin)], outer);
    // Each text option is at most 30 cells, which is less than the 32 columns of the narrowest paper, so no line wraps.
    const inside = (text: string, role: "title" | "heading" | "body") =>
      line([run(text, role, skin)], outer + centreIndent(cells(text), width));
    const title = String(options["title"]);
    const code = String(options["code"]);
    const note = options["note"] === undefined ? undefined : String(options["note"]);
    return group(
      tear(),
      inside(title, "heading"),
      inside(code, "title"),
      ...(note === undefined ? [] : [inside(note, "body")]),
      tear(),
    );
  },
  textOf: (options) => [
    String(options["title"]),
    String(options["code"]),
    ...(options["note"] === undefined ? [] : [String(options["note"])]),
  ],
  sample: { title: "Admit one", code: "A 0042", note: "Keep this part" },
};
