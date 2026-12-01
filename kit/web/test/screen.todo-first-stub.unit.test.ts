import { cutMarks, layout, type ReceiptDocument } from "@tickertape/core";
import { expect, test } from "vitest";
import { expandTodo } from "../../core/scripts/todo-document.js";
import { createFakeClock } from "./fake-clock.js";
import { printDocument, webProfile } from "./screen-helpers.js";


function marksOf(document: ReceiptDocument, profile: ReturnType<typeof webProfile>) {
  const laid = layout(document, profile.printer);
  if (!laid.ok) throw new Error(laid.message);
  return cutMarks(laid.page);
}

// The topmost stub of the to-do document has a tear line above it, so it tears off alone (stub-additions, Requirement 5).
test("tearing at the first tear line takes the first stub's title and nothing else", async () => {
  const profile = webProfile({ width: 384 });
  const expanded = expandTodo(profile.printer);
  if (!expanded.ok) throw new Error(expanded.message);
  const document = expanded.document;
  const marks = marksOf(document, profile);
  expect(marks).toHaveLength(4);
  const printed = await printDocument({ document, profile, clock: createFakeClock(), prepare: (printer) => printer.setCutMarks(marks) });
  expect(printed.printer.tearPoints()).toEqual(marks);
  const stride = printed.bitmap.width / 8;
  const section = printed.bitmap.data.slice(marks[0]!.row * stride, marks[1]!.row * stride);

  // The paper's first stub is the last to-do of the list. Drawn alone between two tear lines it gives the same dots.
  const first = expanded.document.parts;
  const from = first.findIndex((part) => part.name === "cut");
  const to = first.findIndex((part, index) => index > from && part.name === "cut");
  expect(JSON.stringify(first.slice(from, to + 1))).toContain("Milk");
  const alone = { ...expanded.document, parts: first.slice(from, to + 1) } as ReceiptDocument;
  const aloneMarks = marksOf(alone, profile);
  const drawn = await printDocument({ document: alone, profile, clock: createFakeClock(), prepare: (printer) => printer.setCutMarks(aloneMarks) });
  const expected = drawn.bitmap.data.slice(aloneMarks[0]!.row * stride, aloneMarks[1]!.row * stride);
  expect(Array.from(section)).toEqual(Array.from(expected));

  expect(printed.printer.tearOffAt(0)).toBe(true);
  expect(printed.printer.shownRows()).toBe(printed.bitmap.height - (marks[1]!.row - marks[0]!.row));
  expect(printed.printer.tearPoints()).toHaveLength(3);
});
