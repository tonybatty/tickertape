import type { ComponentContext } from "@tickertape/core";
import type { Capabilities } from "./types.js";

export const MAX_TODOS = 8;
export const MAX_TODO_CHARS = 60;

type AnyPart = Record<string, unknown>;

/** Trim, drop empty text and text over 60 characters, keep at most 8. */
export function normaliseTodos(raw: readonly unknown[]): string[] {
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const text = item.trim().replace(/\s+/g, " ");
    if (text.length === 0 || Array.from(text).length > MAX_TODO_CHARS) continue;
    out.push(text);
    if (out.length === MAX_TODOS) break;
  }
  return out;
}

/** Greedy wrap at spaces. A word longer than `columns` is broken at `columns`. */
export function wrapText(text: string, columns: number): string[] {
  const lines: string[] = [];
  let current = "";
  for (const word of text.split(" ")) {
    let w = word;
    while (Array.from(w).length > columns) {
      if (current !== "") {
        lines.push(current);
        current = "";
      }
      const chars = Array.from(w);
      lines.push(chars.slice(0, columns).join(""));
      w = chars.slice(columns).join("");
    }
    if (w === "") continue;
    if (current === "") current = w;
    else if (Array.from(current).length + 1 + Array.from(w).length <= columns) current += " " + w;
    else {
      lines.push(current);
      current = w;
    }
  }
  if (current !== "") lines.push(current);
  return lines;
}

const line = (text: string, bold = false, indent = 0): AnyPart =>
  indent > 0 ? { name: "textLine", text: [{ text, bold }], indent } : { name: "textLine", text: [{ text, bold }] };

/** The Big_Stub when the kit has it, else the Fallback_Stub built here. Same words either way. */
export function todoStub(text: string, _index: number, caps: Capabilities, ctx: ComponentContext): AnyPart {
  if (caps.bigStub) return { name: "stub", title: text, big: true };
  const columns = Math.min(32, ctx.columns);
  const outer = Math.floor((ctx.columns - columns) / 2);
  const children: AnyPart[] = [{ name: "blankLine" }];
  for (const l of wrapText(text, columns)) {
    children.push(line(l, true, outer + Math.floor((columns - Array.from(l).length) / 2)));
  }
  children.push({ name: "blankLine" });
  return { name: "group", children };
}

export function tearLine(caps: Capabilities, ctx: ComponentContext, partial: boolean): AnyPart {
  if (caps.partialCut && partial) return { name: "cut", style: "partial" };
  if (caps.tearCut) return { name: "cut", style: "tear" };
  return line("- ".repeat(Math.ceil(ctx.columns / 2)).slice(0, ctx.columns).trimEnd());
}

/**
 * The to-dos from the last to the first, so the first is at the foot. A tear line sits above every stub,
 * the top one included, so each stub lies between two tears (the foot of the paper is the lowest edge) and
 * tears off on its own. None follows the last stub. The tear above the top stub is from Tony's stage 3b
 * review note of 1 December 2026; Requirement 6.5 says only "between two stubs".
 */
export function todosChildren(
  todos: readonly string[],
  caps: Capabilities,
  ctx: ComponentContext,
  partial: boolean,
  /** A picture stub for the Haunt's coffins, or null to use the plain stub. */
  make?: (text: string) => AnyPart | null,
): AnyPart[] | null {
  if (todos.length === 0) return null;
  const out: AnyPart[] = [];
  for (let i = todos.length - 1; i >= 0; i--) {
    out.push(tearLine(caps, ctx, partial));
    out.push(make?.(todos[i]!) ?? todoStub(todos[i]!, i, caps, ctx));
  }
  return out;
}
