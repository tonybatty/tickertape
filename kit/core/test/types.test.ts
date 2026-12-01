import { describe, expectTypeOf, test } from "vitest";
import type {
  CutPart,
  ImageData,
  ListItemPart,
  Part,
  ReceiptDocument,
  StyledText,
  TableColumn,
  TablePart,
  TextLinePart,
} from "../src/types.js";

// `tsc` checks these as part of `pnpm test`. The runtime body only has to exist.
describe("derived types", () => {
  test("TextLinePart has the options from design.md", () => {
    expectTypeOf<TextLinePart["name"]>().toEqualTypeOf<"textLine">();
    expectTypeOf<TextLinePart["text"]>().toEqualTypeOf<StyledText>();
    expectTypeOf<Required<TextLinePart>["indent"]>().toEqualTypeOf<number>();
    expectTypeOf<Required<TextLinePart>["priority"]>().toEqualTypeOf<number>();
    expectTypeOf<Required<TextLinePart>["variants"]>().toEqualTypeOf<readonly TextLinePart[]>();
    expectTypeOf<keyof TextLinePart>().toEqualTypeOf<
      "name" | "text" | "indent" | "size" | "priority" | "variants"
    >();
  });

  test("TablePart has the options from design.md", () => {
    expectTypeOf<TablePart["name"]>().toEqualTypeOf<"table">();
    expectTypeOf<TablePart["columns"]>().toEqualTypeOf<readonly TableColumn[]>();
    expectTypeOf<TablePart["rows"]>().toEqualTypeOf<readonly (readonly StyledText[])[]>();
    expectTypeOf<Required<TablePart>["headerRows"]>().toEqualTypeOf<
      readonly (readonly StyledText[])[]
    >();
    expectTypeOf<Required<TablePart>["footerRows"]>().toEqualTypeOf<
      readonly (readonly StyledText[])[]
    >();
    expectTypeOf<Required<TablePart>["variants"]>().toEqualTypeOf<readonly TablePart[]>();
    expectTypeOf<Required<TableColumn>>().toEqualTypeOf<{ priority: number; minWidth: number }>();
  });

  test("listItem has children and no indent, and image data has four fields", () => {
    expectTypeOf<Required<ListItemPart>["children"]>().toEqualTypeOf<readonly Part[]>();
    expectTypeOf<ListItemPart>().not.toHaveProperty("indent");
    expectTypeOf<ImageData>().toEqualTypeOf<{
      data: string;
      width: number;
      height: number;
      byteSize: number;
    }>();
  });

  test("cut has only a name and a style", () => {
    expectTypeOf<CutPart>().toEqualTypeOf<{ name: "cut"; style?: "full" | "partial" | "tear" }>();
    expectTypeOf<CutPart>().not.toHaveProperty("priority");
    expectTypeOf<CutPart>().not.toHaveProperty("variants");
    expectTypeOf<CutPart>().not.toHaveProperty("indent");
  });

  test("optional options are absent-or-value, never | undefined", () => {
    const text: StyledText = [{ text: "a", bold: false }];
    expectTypeOf<{ name: "textLine"; text: StyledText; indent: 2 }>().toMatchTypeOf<TextLinePart>();
    expectTypeOf<{ name: "textLine"; text: StyledText }>().toMatchTypeOf<TextLinePart>();
    expectTypeOf<{
      name: "textLine";
      text: StyledText;
      indent: undefined;
    }>().not.toMatchTypeOf<TextLinePart>();
    // @ts-expect-error `undefined` is not a valid value for an optional option
    const bad: TextLinePart = { name: "textLine", text, indent: undefined };
    void bad;
  });

  test("ReceiptDocument holds the union of every Part except listItem", () => {
    expectTypeOf<ReceiptDocument["parts"]>().toEqualTypeOf<readonly Part[]>();
    expectTypeOf<Part["name"]>().toEqualTypeOf<
      "textLine" | "blankLine" | "bar" | "image" | "group" | "list" | "table" | "qrCode" | "cut"
    >();
    expectTypeOf<ReceiptDocument["version"]>().toEqualTypeOf<string>();
  });
});
