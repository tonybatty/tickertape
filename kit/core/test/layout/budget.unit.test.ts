import { expect, test } from "vitest";
import type { ReceiptDocument } from "../../src/types.js";
import { stepsOf, wide } from "./budget.helpers.js";
import { pageOf } from "./layout.helpers.js";

const line = (text: string, extra: Record<string, unknown> = {}) => ({ name: "textLine", text: [{ text, bold: false }], ...extra });

test("a Variant with other children does not inherit what happened to the children of the full Part", () => {
  const document = {
    version: 1,
    parts: [
      {
        name: "group",
        priority: 10,
        children: [line("a", { priority: 0, variants: [line("b")] }), line("c")],
        variants: [{ name: "group", children: [line("d")] }],
      },
      line("keep", { priority: 90 }),
    ],
  } as unknown as ReceiptDocument;
  // A budget of one line forces every possible step. It must not throw.
  const page = pageOf(document, wide, 0.1);
  expect(stepsOf(page.layoutReport).length).toBeGreaterThan(0);
  expect(page.partSpans.length).toBeGreaterThan(0);
});
