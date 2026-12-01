import { isInvisibleCharacter, isLineBreakCharacter } from "../layout/chars.js";
import type { TextLinePart } from "../types.js";
import { bigStubColumns, stubColumns } from "./sizes.js";
import type { AcceptedSkin, ComponentDefinition } from "./types.js";
import { cells, centreIndent, group, line, mark, repeatTo, run } from "./text.js";

/** Splits text on the line-break characters layout knows, so a break in the title starts a new line. */
function splitBreaks(text: string): string[] {
  const pieces: string[] = [""];
  for (const character of Array.from(text)) {
    if (isLineBreakCharacter(character)) pieces.push("");
    else pieces[pieces.length - 1] += character;
  }
  return pieces;
}

const hasInk = (text: string): boolean => Array.from(text).some((character) => character !== " " && !isInvisibleCharacter(character));

/**
 * Breaks a title into lines of at most `width` code points (stub-additions, Requirement 6.3 and 6.4).
 * It breaks at spaces, cuts a word longer than a line at the line width, and drops nothing but the
 * spaces at the breaks. A text with no break that fits is returned as it is.
 */
function wrapTitle(text: string, width: number): string[] {
  if (cells(text) <= width && !Array.from(text).some(isLineBreakCharacter)) return [text];
  const lines: string[] = [];
  for (const piece of splitBreaks(text)) {
    let current = "";
    for (const word of piece.split(" ")) {
      const candidate = current === "" ? word : `${current} ${word}`;
      if (cells(candidate) <= width) {
        current = candidate;
        continue;
      }
      if (current !== "") lines.push(current);
      let rest = Array.from(word);
      while (rest.length > width) {
        lines.push(rest.slice(0, width).join(""));
        rest = rest.slice(width);
      }
      current = rest.join("");
    }
    if (current !== "") lines.push(current);
  }
  const inked = lines.filter(hasInk);
  return inked.length > 0 ? inked : [text];
}

/** A size-2 line of the title. */
function bigLine(text: string, skin: AcceptedSkin, indent: number): TextLinePart {
  const base = line([run(text, "heading", skin)], indent);
  return { ...base, size: 2 };
}

/** A ticket stub that is 58 mm wide on every paper, set in the middle. */
export const stub: ComponentDefinition = {
  name: "stub",
  description:
    "A tear-off stub between two perforation rows. It is the same size on every paper width. With big, the title is large, wraps, and has no perforation rows of its own.",
  options: [
    { name: "title", kind: "text", required: true, min: 1, max: 60, description: "What the stub is for." },
    { name: "code", kind: "text", required: false, min: 1, max: 24, description: "The code or number on the stub." },
    { name: "note", kind: "text", required: false, min: 1, max: 30, description: "A short note at the bottom." },
    {
      name: "big",
      kind: "boolean",
      required: false,
      default: false,
      description: "Large title text that wraps, for a to-do. Leaves out the perforation rows.",
    },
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
    // Each line is at most the stub's width in cells, so no line wraps in layout.
    const inside = (text: string, role: "title" | "heading" | "body") =>
      line([run(text, role, skin)], outer + centreIndent(cells(text), width));
    const title = String(options["title"]);
    const code = options["code"] === undefined ? undefined : String(options["code"]);
    const note = options["note"] === undefined ? undefined : String(options["note"]);
    const rest = [...(code === undefined ? [] : [inside(code, "title")]), ...(note === undefined ? [] : [inside(note, "body")])];

    if (options["big"] === true) {
      const lines = wrapTitle(title, bigStubColumns(context));
      const titleLines =
        lines.length === 1
          ? [bigLine(lines[0]!, skin, outer + Math.max(0, Math.floor((width - 2 * cells(lines[0]!)) / 2)))]
          : lines.map((text) => bigLine(text, skin, outer));
      return group(...titleLines, ...rest);
    }
    const titleLines = wrapTitle(title, width).map((text) => inside(text, "heading"));
    return group(tear(), ...titleLines, ...rest, tear());
  },
  textOf: (options) => [
    String(options["title"]),
    ...(options["code"] === undefined ? [] : [String(options["code"])]),
    ...(options["note"] === undefined ? [] : [String(options["note"])]),
  ],
  sample: { title: "Admit one", code: "A 0042", note: "Keep this part" },
};
