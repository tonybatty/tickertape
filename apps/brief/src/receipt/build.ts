import { CURRENT_VERSION, type DeviceProfile, type ReceiptDocument } from "@tickertape/core";
import type { Kit } from "../kit.js";
import { applyDecisions, decisionsFrom } from "./budget.js";
import { fitsFor } from "./fits.js";
import { PRIORITY, SECTIONS_BUILT, SECTION_FUNCTIONS, SECTION_ORDER } from "./sections.js";
import type { Capabilities, PaperInput, PaperResult, SectionId } from "./types.js";

const round1 = (n: number): number => Math.round(n * 10) / 10;

/**
 * The one builder. Pure: it reads no clock, storage or network.
 * Sections -> expand -> layout with the budget -> keep the Cut_Order Decisions -> apply -> layout again.
 */
export function buildPaper(input: PaperInput, profile: DeviceProfile, kit: Kit, caps: Capabilities): PaperResult {
  const parsed = kit.contextFor(profile.printer);
  if (!parsed.ok) return { ok: false, field: parsed.field, message: parsed.message };
  const env = { context: parsed.context, caps };

  const ids: SectionId[] = [];
  const parts: unknown[] = [];
  const absent = new Map<SectionId, string>();
  const notes = new Map<SectionId, string>();
  for (const id of SECTION_ORDER) {
    if (!SECTIONS_BUILT.includes(id)) continue;
    const make = SECTION_FUNCTIONS[id];
    if (make === undefined) continue;
    const out = make(input, env);
    if ("absent" in out) {
      absent.set(id, out.absent);
      continue;
    }
    if (out.note !== undefined) notes.set(id, out.note);
    ids.push(id);
    parts.push({
      name: "group",
      priority: PRIORITY[id],
      children: out.children,
      ...(out.variants !== undefined ? { variants: out.variants.map((children) => ({ name: "group", children })) } : {}),
    });
  }

  const skin = input.haunt ? kit.halloweenSkin : kit.everydaySkin;
  const expanded = kit.expand({ version: CURRENT_VERSION, parts }, kit.componentParts(skin), kit.standardRegistry, undefined, parsed.context);
  if (!expanded.ok) {
    const first = expanded.errors[0];
    const index = first?.path[1];
    const where = typeof index === "number" ? (ids[index] ?? "document") : "document";
    return { ok: false, field: where, message: `The ${where} section could not be built: ${first?.message ?? "unknown"}` };
  }

  const budgeted = kit.layout(expanded.document as ReceiptDocument, profile.printer, { lengthBudgetMm: input.budgetCm * 10 });
  if (!budgeted.ok) return { ok: false, field: budgeted.field, message: budgeted.message };
  const { decisions } = decisionsFrom(budgeted.page.layoutReport, ids);
  const document = applyDecisions(expanded.document as ReceiptDocument, decisions);

  const final = kit.layout(document, profile.printer);
  if (!final.ok) return { ok: false, field: final.field, message: final.message };
  const lengthCm = round1(final.page.totalLengthMm / 10);
  const overBudget = lengthCm > input.budgetCm ? round1(lengthCm - input.budgetCm) : null;
  return { ok: true, document, page: final.page, fits: fitsFor(ids, absent, decisions, notes), lengthCm, overBudget };
}
