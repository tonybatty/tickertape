import { CURRENT_VERSION, cutMarks, layout, type CutMark, type ReceiptDocument } from "@tickertape/core";
import fc from "fast-check";
import type { WebDeviceProfile } from "../src/index.js";

// Shared helpers for the stub-additions tests of kit/web.

const word = fc.stringMatching(/^[A-Za-z]{1,10}$/);
const line = fc.array(word, { minLength: 1, maxLength: 5 }).map((words) => ({ name: "textLine", text: [{ text: words.join(" "), bold: false }] }));

/** A note line, then stubs of one to four text lines, each followed by a tear line. */
export const arbStubDocument: fc.Arbitrary<ReceiptDocument> = fc
  .array(fc.array(line, { minLength: 1, maxLength: 4 }), { minLength: 1, maxLength: 4 })
  .map((stubs) => ({
    version: CURRENT_VERSION,
    parts: [{ name: "textLine", text: [{ text: "To do", bold: true }] }, ...stubs.flatMap((lines) => [...lines, { name: "cut", style: "tear" }])],
  }) as unknown as ReceiptDocument);

/** The Cut_Marks of a document laid out for a profile. */
export function marksOf(document: ReceiptDocument, profile: WebDeviceProfile): CutMark[] {
  const laid = layout(document, profile.printer);
  if (!laid.ok) throw new Error(laid.message);
  return cutMarks(laid.page);
}
