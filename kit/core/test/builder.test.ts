import { describe, expect, expectTypeOf, test } from "vitest";
import { builder, createBuilder, type BuilderOptions } from "../src/builder.js";
import { standardRegistry } from "../src/parts/index.js";
import type { ListItemPart, TablePart, TextLinePart } from "../src/types.js";
import { validate } from "../src/validate/index.js";
import { CURRENT_VERSION } from "../src/version.js";

const run = (text: string) => [{ text, bold: false }];

function ok<T extends { ok: boolean }>(result: T): Extract<T, { ok: true }> {
  if (!result.ok) throw new Error(JSON.stringify(result));
  return result as Extract<T, { ok: true }>;
}

describe("Builder", () => {
  test("has one function per name in standardRegistry.names", () => {
    for (const name of standardRegistry.names) {
      expect(typeof (builder as unknown as Record<string, unknown>)[name]).toBe("function");
    }
    expect(typeof builder.document).toBe("function");
  });

  test("document(...) sets the current version and returns a ValidationResult", () => {
    const result = builder.document([ok(builder.textLine({ text: "hi" }))]);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.document.version).toBe(CURRENT_VERSION);
      expect(result.document.parts).toEqual([{ name: "textLine", text: run("hi") }]);
    }
  });

  test("document(...) accepts an empty list", () => {
    expect(builder.document([])).toEqual({ ok: true, document: { version: CURRENT_VERSION, parts: [] } });
  });

  test("document(...) with an unsupported version fails", () => {
    expect(builder.document([], { version: "999" }).ok).toBe(false);
  });

  test("invalid arguments give { ok: false } with paths relative to the Part", () => {
    // @ts-expect-error `text` is required
    const missing = builder.textLine({});
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.errors[0]?.path).toEqual([]);

    // @ts-expect-error `bogus` is not an option
    const unknown = builder.textLine({ text: "x", bogus: 1 });
    expect(unknown.ok).toBe(false);
    if (!unknown.ok) expect(unknown.errors[0]?.path).toEqual(["bogus"]);

    const range = builder.textLine({ text: "x", indent: -1 });
    expect(range.ok).toBe(false);
    if (!range.ok) expect(range.errors[0]?.path).toEqual(["indent"]);
  });

  test("a call never throws on unusable arguments", () => {
    const loose = builder as unknown as Record<string, (o?: unknown) => { ok: boolean }>;
    for (const name of standardRegistry.names) {
      for (const bad of [null, 5, "text", [], { x: { y: null } }]) {
        expect(() => loose[name]?.(bad)).not.toThrow();
      }
    }
    expect(loose["textLine"]?.(null)?.ok).toBe(false);
  });

  test("a cut and a blankLine need no options", () => {
    expect(builder.cut().ok).toBe(true);
    expect(builder.blankLine().ok).toBe(true);
  });

  test("a Part with a failed child reports the child's errors under the option", () => {
    const bad = builder.textLine({ text: "x", indent: -1 });
    const group = builder.group({ children: [bad as never] });
    expect(group.ok).toBe(false);
    if (!group.ok) expect(group.errors[0]?.path).toEqual(["children", 0, "indent"]);
  });

  test("a failed result passed to document is reported, not thrown", () => {
    const bad = builder.textLine({ text: "x", indent: -1 });
    const result = builder.document([bad as never]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]?.path).toEqual(["parts", 0, "indent"]);
  });

  describe("container Parts accept Builder-built children", () => {
    test("group", () => {
      const inner = ok(builder.textLine({ text: "a" }));
      const group = ok(builder.group({ children: [inner] }));
      expect(group.part).toEqual({ name: "group", children: [inner.part] });
    });

    test("list with listItems that have children", () => {
      const child = ok(builder.textLine({ text: "child" }));
      const item = ok(builder.listItem({ text: "one", children: [child] }));
      const list = ok(builder.list({ items: [item], markerStyle: "numbered" }));
      const doc = ok(builder.document([list]));
      expect(doc.document.parts).toEqual([
        {
          name: "list",
          markerStyle: "numbered",
          items: [{ name: "listItem", text: run("one"), children: [{ name: "textLine", text: run("child") }] }],
        },
      ]);
    });

    test("variants", () => {
      const variant = ok(builder.textLine({ text: "short" }));
      const line = ok(builder.textLine({ text: "long", variants: [variant] }));
      expect(line.part.variants).toEqual([variant.part]);
    });

    test("a listItem builds on its own and fails when invalid", () => {
      expect(builder.listItem({ text: "a" }).ok).toBe(true);
      // @ts-expect-error `text` is required
      expect(builder.listItem({}).ok).toBe(false);
    });

    test("a listItem is rejected as a top-level document Part", () => {
      const item = ok(builder.listItem({ text: "a" }));
      // @ts-expect-error a listItem is not a document Part
      expect(builder.document([item]).ok).toBe(false);
    });
  });

  test("optional options passed as undefined are omitted", () => {
    const line = ok(builder.textLine({ text: "x", indent: undefined, priority: undefined, variants: undefined }));
    expect(Object.keys(line.part).sort()).toEqual(["name", "text"]);

    const table = ok(
      builder.table({
        // The cast stands in for plain JavaScript callers, who can pass undefined.
        columns: [{ priority: undefined } as never],
        rows: [["a"]],
        headerRows: undefined,
      }),
    );
    expect(table.part).toEqual({ name: "table", columns: [{}], rows: [[run("a")]] });
    expect(JSON.stringify(table.part)).not.toContain("undefined");
  });

  describe("a plain string becomes [{ text, bold: false }]", () => {
    test("textLine text", () => {
      expect(ok(builder.textLine({ text: "hi" })).part.text).toEqual(run("hi"));
    });

    test("listItem text", () => {
      expect(ok(builder.listItem({ text: "hi" })).part.text).toEqual(run("hi"));
    });

    test("table cells in rows, headerRows and footerRows, mixed with Styled_Text", () => {
      const bold = [{ text: "b", bold: true }];
      const table = ok(
        builder.table({
          columns: [{}, {}],
          rows: [["a", bold]],
          headerRows: [["h1", "h2"]],
          footerRows: [[bold, "f"]],
        }),
      );
      expect(table.part.rows).toEqual([[run("a"), bold]]);
      expect(table.part.headerRows).toEqual([[run("h1"), run("h2")]]);
      expect(table.part.footerRows).toEqual([[bold, run("f")]]);
    });

    test("the Validator still rejects a plain string", () => {
      const raw = { version: "1", parts: [{ name: "textLine", text: "hi" }] };
      expect(validate(raw, standardRegistry).ok).toBe(false);
    });
  });

  describe("Limits given to the Builder apply", () => {
    test("maxTextLength", () => {
      const small = createBuilder({ maxTextLength: 3 });
      expect(small.textLine({ text: "abc" }).ok).toBe(true);
      expect(small.textLine({ text: "abcd" }).ok).toBe(false);
      expect(builder.textLine({ text: "abcd" }).ok).toBe(true);
    });

    test("maxParts is checked by document", () => {
      const small = createBuilder({ maxParts: 1 });
      const a = ok(small.blankLine());
      const b = ok(small.blankLine());
      expect(small.document([a]).ok).toBe(true);
      expect(small.document([a, b]).ok).toBe(false);
    });

    test("invalid Limits give { ok: false }", () => {
      const broken = createBuilder({ maxParts: -1 });
      expect(broken.textLine({ text: "x" }).ok).toBe(false);
      expect(broken.document([]).ok).toBe(false);
    });
  });

  test("option names and types of textLine and table match the derived types", () => {
    expectTypeOf<BuilderOptions<TextLinePart>["text"]>().toEqualTypeOf<
      TextLinePart["text"] | string
    >();
    expectTypeOf<keyof BuilderOptions<TextLinePart>>().toEqualTypeOf<keyof Omit<TextLinePart, "name">>();
    expectTypeOf<BuilderOptions<TextLinePart>["indent"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<BuilderOptions<TablePart>["columns"]>().toEqualTypeOf<TablePart["columns"]>();
    expectTypeOf<keyof BuilderOptions<TablePart>>().toEqualTypeOf<keyof Omit<TablePart, "name">>();
    expectTypeOf<BuilderOptions<TablePart>["rows"]>().toEqualTypeOf<
      readonly (readonly (TextLinePart["text"] | string)[])[]
    >();
    expectTypeOf<BuilderOptions<ListItemPart>["text"]>().toEqualTypeOf<ListItemPart["text"] | string>();
  });
});
