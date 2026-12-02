import {
  componentParts,
  contextFor,
  expand,
  halloweenSkin,
  layout,
  render,
  standardRegistry,
  type Page,
  type ReceiptDocument,
  type ValidationError,
} from "@tickertape/core";
import type { WebDeviceProfile } from "@tickertape/web";
import { PLAYGROUND_TEXT as T } from "./playground-text";

export type CheckResult = { ok: true; expanded: ReceiptDocument; page: Page } | { ok: false; message: string };

const SHOWN = 3;

/** A Path from the kit, in plain words: `["parts", 1, "text"]` is "part 2, field text". */
export function describePath(path: readonly (string | number)[]): string {
  if (path.length === 0) return "the document";
  const [head, index, ...rest] = path;
  const words: string[] = [];
  if (head === "parts" && typeof index === "number") words.push(`part ${index + 1}`);
  else words.push(...[head, index].filter((p) => p !== undefined).map(wordFor));
  words.push(...rest.map(wordFor));
  return words.join(", ");
}

const wordFor = (p: string | number | undefined): string => (typeof p === "number" ? `entry ${p + 1}` : `field ${String(p)}`);

/** The message for errors from `expand`: the kit's text, each at its place, then what to do. */
export function describeErrors(errors: readonly ValidationError[]): string {
  const lines = errors.slice(0, SHOWN).map((error) => `${describePath(error.path)}: ${error.message}`);
  const more = errors.length > SHOWN ? [T.more] : [];
  return [T.invalidHead, ...lines, ...more, T.steps].join("\n");
}

const oneProblem = (text: string): string => [T.invalidHead, text, T.steps].join("\n");

function parse(text: string): { ok: true; value: unknown } | { ok: false; message: string } {
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch (error) {
    const at = /position (\d+)/.exec(error instanceof Error ? error.message : "");
    return { ok: false, message: oneProblem(at === null ? T.notJson : `${T.notJsonAt} ${at[1]}.`) };
  }
}

/** Reads, expands, lays out and renders the text for this paper, the way the site's hello receipt is made. It never throws. */
export function checkDocument(text: string, device: WebDeviceProfile): CheckResult {
  if (text.trim() === "") return { ok: false, message: T.empty };
  const parsed = parse(text);
  if (!parsed.ok) return parsed;
  try {
    const context = contextFor(device.printer);
    if (!context.ok) return { ok: false, message: oneProblem(`${context.field}: ${context.message}`) };
    const expanded = expand(parsed.value, componentParts(halloweenSkin), standardRegistry, undefined, context.context);
    if (!expanded.ok) return { ok: false, message: describeErrors(expanded.errors) };
    const document = expanded.document as unknown as ReceiptDocument;
    const laid = layout(document, device.printer);
    if (!laid.ok) return { ok: false, message: oneProblem(`${laid.field}: ${laid.message}`) };
    const drawn = render(laid.page, device.printer);
    if (!drawn.ok) return { ok: false, message: oneProblem(drawn.error.message) };
    return { ok: true, expanded: document, page: laid.page };
  } catch {
    return { ok: false, message: oneProblem("The receipt could not be made from this document.") };
  }
}
