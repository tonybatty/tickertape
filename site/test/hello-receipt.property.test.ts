import fc from "fast-check";
import { GENERIC_58MM, withPrintWidth } from "@tickertape/web";
import { describe, expect, test } from "vitest";
import { makeHello } from "../src/hello-receipt";

// Feature: site, Property 6: The hello receipt works at every paper width
// Validates: Requirements 3.8
describe("Property 6: the hello receipt works at every paper width", () => {
  test("ok at 384, 512 and 576 dots, with no note that says text was cut", () => {
    fc.assert(
      fc.property(fc.constantFrom(384, 512, 576), (dots) => {
        const sized = withPrintWidth(GENERIC_58MM, dots);
        expect(sized.ok).toBe(true);
        if (!sized.ok) return;
        const hello = makeHello(sized.profile);
        expect(hello.ok).toBe(true);
        if (!hello.ok) return;
        expect(hello.bitmap.width).toBe(dots);
        const cut = hello.page.layoutReport.filter((note) => ["truncated", "column-dropped", "part-removed", "budget-exceeded"].includes(note.kind));
        expect(cut).toEqual([]);
      }),
      { numRuns: 100 },
    );
  });
});
