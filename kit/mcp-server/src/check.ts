import {
  PROFILE_58MM,
  PROFILE_80MM,
  componentParts,
  contextFor,
  everydaySkin,
  expand,
  layout,
  pngDriver,
  render,
  standardRegistry,
  validateDeviceProfile,
  type DeviceProfile,
  type LayoutNote,
  type Page,
  type ReceiptDocument,
} from "@tickertape/core";

export type PaperMm = 58 | 80;
export type PathSegments = readonly (string | number)[];
export interface KitError {
  path: PathSegments;
  message: string;
  suggestion?: string;
}
export interface PaperReport {
  lengthMm: number;
  notes: readonly LayoutNote[];
}
export type Invalid = { result: "invalid"; errors: readonly KitError[] };
export type CheckAnswer = { result: "valid"; papers: { "58mm": PaperReport; "80mm": PaperReport } } | Invalid;
export type PreviewAnswer =
  | { ok: true; png: Uint8Array; widthDots: number; heightDots: number; lengthMm: number }
  | { ok: false; answer: Invalid };

const PAPERS: readonly { mm: PaperMm; device: DeviceProfile }[] = [
  { mm: 58, device: PROFILE_58MM },
  { mm: 80, device: PROFILE_80MM },
];

const invalid = (message: string): Invalid => ({ result: "invalid", errors: [{ path: [], message }] });

/** Expands the pieces for this paper, then lays the Document out. The input is not changed. */
function prepare(input: unknown, paper: { mm: PaperMm; device: DeviceProfile }): { ok: true; page: Page } | { ok: false; answer: Invalid } {
  const label = `${paper.mm} mm`;
  try {
    const context = contextFor(paper.device.printer);
    if (!context.ok) return { ok: false, answer: invalid(`${label} profile failed on ${context.field}: ${context.message}`) };
    const expanded = expand(input, componentParts(everydaySkin), standardRegistry, undefined, context.context);
    if (!expanded.ok) {
      const errors = expanded.errors.map((error): KitError => ({
        path: [...error.path],
        message: error.message,
        ...(error.suggestion === undefined ? {} : { suggestion: error.suggestion }),
      }));
      return { ok: false, answer: { result: "invalid", errors } };
    }
    const laid = layout(expanded.document as unknown as ReceiptDocument, paper.device.printer);
    if (!laid.ok) return { ok: false, answer: invalid(`${label} layout failed on ${laid.field}: ${laid.message}`) };
    return { ok: true, page: laid.page };
  } catch (error) {
    return { ok: false, answer: invalid(`${label} check failed: ${error instanceof Error ? error.message : "unknown error"}`) };
  }
}

/** Valid on both papers with each paper's layout notes, or the first paper's errors. Never throws. */
export function checkDocument(input: unknown): CheckAnswer {
  const small = prepare(input, PAPERS[0]!);
  if (!small.ok) return small.answer;
  const wide = prepare(input, PAPERS[1]!);
  if (!wide.ok) return wide.answer;
  const report = (page: Page): PaperReport => ({ lengthMm: page.totalLengthMm, notes: page.layoutReport });
  return { result: "valid", papers: { "58mm": report(small.page), "80mm": report(wide.page) } };
}

/** The Document as a PNG for one paper, drawn by the kit's own render and PNG driver. Never throws. */
export function previewDocument(input: unknown, paperMm: PaperMm): PreviewAnswer {
  const paper = PAPERS.find((candidate) => candidate.mm === paperMm);
  if (paper === undefined) return { ok: false, answer: invalid(`The paper width must be 58 or 80, not ${String(paperMm)}.`) };
  const prepared = prepare(input, paper);
  if (!prepared.ok) return prepared;
  try {
    const drawn = render(prepared.page, paper.device.printer);
    if (!drawn.ok) return { ok: false, answer: invalid(`${paper.mm} mm render failed: ${drawn.error.message}`) };
    const device = validateDeviceProfile(paper.device);
    if (!device.ok) return { ok: false, answer: invalid(device.error.message) };
    const encoded = pngDriver.encode({ receipts: [drawn.bitmap] }, device.profile);
    if (!encoded.ok) return { ok: false, answer: invalid(`${paper.mm} mm PNG failed: ${encoded.error.message}`) };
    return {
      ok: true,
      png: encoded.outputs[0]!,
      widthDots: drawn.bitmap.width,
      heightDots: drawn.bitmap.height,
      lengthMm: prepared.page.totalLengthMm,
    };
  } catch (error) {
    return { ok: false, answer: invalid(`${paper.mm} mm preview failed: ${error instanceof Error ? error.message : "unknown error"}`) };
  }
}
