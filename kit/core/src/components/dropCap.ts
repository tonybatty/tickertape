import type { StyledRun } from "../types.js";
import type { ComponentDefinition } from "./types.js";
import { cells, group, line, run } from "./text.js";

// After any spaces: up to three marks of punctuation or symbols, then the first letter.
const LEADING = /^\s*([\p{P}\p{S}]*)(\p{L})/u;
const MAX_PUNCTUATION = 3;

/** The first letter of a story, set in the `title` Role beside the rest of the text. */
export const dropCap: ComponentDefinition = {
  name: "dropCap",
  description: "Text with its first letter set apart. An opening quotation mark stays in front of the letter, in the body style.",
  options: [{ name: "text", kind: "text", required: true, min: 1, max: 600, description: "The text of the paragraph." }],
  skinFields: [],
  widerPaper: {
    behaviour: "fills",
    says: "The text column is wider, so the paragraph wraps less. It is never taller.",
  },
  build(options, skin) {
    const text = String(options["text"]);
    const found = LEADING.exec(text);
    if (found === null || cells(found[1]!) > MAX_PUNCTUATION) {
      return group(line([run(text, "body", skin)]));
    }
    const prefix = found[1]!;
    const cap = found[2]!;
    const rest = text.slice(found[0].length).replace(/^\s+/, "");
    const first: StyledRun[] = [...(prefix === "" ? [] : [run(prefix, "body", skin)]), run(cap, "title", skin)];
    return group({
      name: "table",
      // No gap: the rest of the first word follows the cap letter directly (Requirement 17.2).
      gap: 0,
      columns: [
        { priority: 90, minWidth: cells(prefix) + 1 },
        { priority: 100, minWidth: 1 },
      ],
      rows: [rest === "" ? [first] : [first, [run(rest, "body", skin)]]],
    });
  },
  textOf: (options) => [String(options["text"])],
  sample: { text: "\u201CThe lantern was lit long before anyone came to the shop, and it burned until the morning.\u201D" },
};
