import { CURRENT_VERSION, type DeviceProfile, type ReceiptDocument } from "@tickertape/core";
import type { Kit } from "../kit.js";
import { MARGIN, dressFor } from "./broadsheet/pictures.js";
import { applyDecisions, decisionsFrom } from "./budget.js";
import { WORDS } from "./words.js";
import { fitsFor } from "./fits.js";
import { HAUNT_PRIORITY, PRIORITY, SECTIONS_BUILT, SECTION_FUNCTIONS, SECTION_ORDER } from "./sections.js";
import type { Capabilities, ChoosableId, PaperInput, PaperResult, SectionId } from "./types.js";

/**
 * Parts that print text or a code, and so are moved one cell in from the left margin. Pictures are not: each is centred
 * across the whole paper, which leaves the same paper each side (spec fix-centre-paper).
 */
const LEAVES = new Set(["textLine", "qrCode"]);

function indentLeaves<T>(node: T): T {
  if (Array.isArray(node)) return node.map(indentLeaves) as unknown as T;
  if (typeof node !== "object" || node === null) return node;
  const part = node as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(part)) out[key] = key === "image" ? value : indentLeaves(value);
  if (typeof part["name"] === "string" && LEAVES.has(part["name"])) out["indent"] = (typeof part["indent"] === "number" ? part["indent"] : 0) + 1;
  return out as T;
}

const round1 = (n: number): number => Math.round(n * 10) / 10;

/**
 * The one builder. Pure: it reads no clock, storage or network.
 * Sections -> expand -> layout with the budget -> keep the Cut_Order Decisions -> apply -> layout again.
 */
export function buildPaper(input: PaperInput, profile: DeviceProfile, kit: Kit, caps: Capabilities): PaperResult {
  // A margin of one character cell (12 dots) each side. The pieces are built for a content width 24 dots narrower. Text is
  // then moved right by one cell (`indentLeaves`) and pictures are centred, so the margins are equal. The paper is laid out
  // with the profile as it is, because the page prints the document with that profile (`usePrinting`): a narrower layout
  // here measured a different paper from the one that prints, which sat 6 dots right of centre (spec fix-centre-paper).
  const full = profile.printer.contentWidth ?? profile.printer.paperWidth;
  const printer = profile.printer;
  const parsed = kit.contextFor({ ...profile.printer, contentWidth: full - 2 * MARGIN });
  if (!parsed.ok) return { ok: false, field: parsed.field, message: parsed.message };
  const sheet = { dress: dressFor(parsed.context.contentWidth, input.haunt), profile, words: new Map<string, string>(), qr: { data: null as string | null } };
  const env = { context: parsed.context, caps, sheet };

  const ids: SectionId[] = [];
  const parts: unknown[] = [];
  const absent = new Map<SectionId, string>();
  const notes = new Map<SectionId, string>();
  for (const id of SECTION_ORDER) {
    const answer = id === "riddleAnswer";
    if (!SECTIONS_BUILT.includes(id) && !answer) continue;
    const make = SECTION_FUNCTIONS[id];
    if (make === undefined) continue;
    // A Section the visitor turned off is not built. The riddle's answer follows the riddle.
    if (answer ? !ids.includes("riddle") : input.sections?.[id as ChoosableId] === false) {
      if (!answer) absent.set(id, WORDS.turnedOff);
      continue;
    }
    const out = make(input, env);
    if ("absent" in out) {
      absent.set(id, out.absent);
      continue;
    }
    if (out.note !== undefined) notes.set(id, out.note);
    ids.push(id);
    parts.push({
      name: "group",
      priority: (input.haunt ? HAUNT_PRIORITY : PRIORITY)[id],
      children: out.children,
      ...(out.variants !== undefined ? { variants: out.variants.map((children) => ({ name: "group", children })) } : {}),
    });
  }

  const skin = input.haunt ? kit.halloweenSkin : kit.everydaySkin;
  const built = kit.expand({ version: CURRENT_VERSION, parts }, kit.componentParts(skin), kit.standardRegistry, undefined, parsed.context);
  const expanded = built.ok ? { ...built, document: indentLeaves(built.document) } : built;
  if (!expanded.ok) {
    const first = expanded.errors[0];
    const index = first?.path[1];
    const where = typeof index === "number" ? (ids[index] ?? "document") : "document";
    return { ok: false, field: where, message: `The ${where} section could not be built: ${first?.message ?? "unknown"}` };
  }

  const budgeted = kit.layout(expanded.document as ReceiptDocument, printer, { lengthBudgetMm: input.budgetCm * 10 });
  if (!budgeted.ok) return { ok: false, field: budgeted.field, message: budgeted.message };
  const { decisions } = decisionsFrom(budgeted.page.layoutReport, ids);
  // The answer goes with its riddle, so a paper never prints an answer without its question.
  const riddleAt = ids.indexOf("riddle");
  if (riddleAt >= 0 && decisions.some((d) => d.kind === "removed" && d.index === riddleAt)) decisions.push({ kind: "removed", index: ids.indexOf("riddleAnswer") });
  const document = applyDecisions(expanded.document as ReceiptDocument, decisions);

  const final = kit.layout(document, printer);
  if (!final.ok) return { ok: false, field: final.field, message: final.message };
  const lengthCm = round1(final.page.totalLengthMm / 10);
  const overBudget = lengthCm > input.budgetCm ? round1(lengthCm - input.budgetCm) : null;
  // The words of the paper in page order: text rows, and the words set inside each picture.
  const text = final.page.placedItems
    .map((item) => (item.kind === "text" ? (item.text ?? "") : item.kind === "image" && item.image !== undefined ? (sheet.words.get(item.image.data) ?? "") : ""))
    .filter((t) => t !== "")
    .join("\n");
  const qr = final.page.placedItems.some((i) => i.kind === "qr") ? input.storiesAddress : sheet.qr.data;
  // Rows of pictures with no words: engravings, the sudoku grids and blank spacers. The spacing test skips them as art.
  const art = final.page.placedItems.flatMap((i) => (i.kind === "image" && i.image !== undefined && (sheet.words.get(i.image.data) ?? "") === "" ? [{ y: i.y, height: i.height }] : []));
  return { ok: true, document, page: final.page, fits: fitsFor(ids, absent, decisions, notes), lengthCm, overBudget, text, qr, art };
}
