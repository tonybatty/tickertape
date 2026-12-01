import type { GroupPart, StyledRun, TextLinePart } from "../types.js";
import type { AcceptedSkin, Role } from "./types.js";

/** Counts code points, which is how layout counts cells. */
export function cells(text: string): number {
  return Array.from(text).length;
}

/** A run in a Role. The skin decides bold and upper case (a to z only, so the length never changes). */
export function run(text: string, role: Role, skin: AcceptedSkin): StyledRun {
  const style = skin.roles[role];
  return { text: style.upper ? text.replace(/[a-z]/g, (letter) => letter.toUpperCase()) : text, bold: style.bold };
}

/** The mark a skin gives a piece's field. An accepted skin always has it. */
export function mark(skin: AcceptedSkin, piece: string, field: string): string {
  const value = skin.marks[piece]?.[field];
  if (value === undefined) throw new Error(`Skin "${skin.id}" has no mark for "${piece}" field "${field}".`);
  return value;
}

/** `unit` repeated to exactly `count` cells, with spaces on the end when `count` is not a multiple. */
export function repeatTo(unit: string, count: number): string {
  if (count <= 0) return "";
  const parts = Array.from(unit);
  if (parts.length === 0) return " ".repeat(count);
  const whole = Math.floor(count / parts.length);
  return unit.repeat(whole) + " ".repeat(count - whole * parts.length);
}

/** The indent that centres `width` cells in `columns`. 0 when it does not fit. */
export function centreIndent(width: number, columns: number): number {
  return Math.max(0, Math.floor((columns - width) / 2));
}

export function line(runs: readonly StyledRun[], indent = 0): TextLinePart {
  return indent > 0 ? { name: "textLine", text: [...runs], indent } : { name: "textLine", text: [...runs] };
}

export function group(...children: GroupPart["children"][number][]): GroupPart {
  return { name: "group", children };
}
