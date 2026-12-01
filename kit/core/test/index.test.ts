import { describe, expect, expectTypeOf, test } from "vitest";
import * as api from "../src/index.js";
import type { Part, ReceiptDocument, StyledText, TextLinePart, ValidationError, ValidationResult } from "../src/index.js";

describe("public entry point", () => {
  test("exports the public API", () => {
    expect(typeof api.validate).toBe("function");
    expect(typeof api.builder).toBe("object");
    expect(typeof api.createBuilder).toBe("function");
    expect(typeof api.generateJsonSchema).toBe("function");
    expect(typeof api.expand).toBe("function");
    expect(api.standardRegistry.names).toContain("textLine");
    expect(api.standardPartDefinitions).toHaveLength(10);
    expect(api.DEFAULT_LIMITS.maxParts).toBeGreaterThan(0);
  });

  test("exports the derived types", () => {
    expectTypeOf<TextLinePart>().toMatchTypeOf<Part>();
    expectTypeOf<ReceiptDocument["parts"]>().toEqualTypeOf<readonly Part[]>();
    expectTypeOf<StyledText>().not.toBeAny();
    expectTypeOf<ValidationResult>().not.toBeAny();
    expectTypeOf<ValidationError["path"]>().not.toBeAny();
  });

  test("a built, expanded document validates through the public API alone", () => {
    const banner: api.CustomPartDefinition = {
      name: "banner",
      expand: (options) => [{ name: "textLine", text: [{ text: String(options["title"]), bold: false }] }],
    };
    const built = api.builder.textLine({ text: "Hello" });
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    const doc = api.builder.document([built]);
    expect(doc.ok).toBe(true);
    if (!doc.ok) return;
    const withCustom = { ...doc.document, parts: [...doc.document.parts, { name: "banner", title: "Hi" }] };
    const expanded = api.expand(withCustom, [banner], api.standardRegistry);
    expect(expanded.ok).toBe(true);
    if (!expanded.ok) return;
    expect(api.validate(JSON.parse(JSON.stringify(expanded.document)), api.standardRegistry).ok).toBe(true);
  });
});
