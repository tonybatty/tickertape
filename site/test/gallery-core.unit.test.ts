import { COMPONENTS, everydaySkin, halloweenSkin, type ComponentDefinition } from "@tickertape/core";
import { GENERIC_58MM } from "@tickertape/web";
import { describe, expect, test } from "vitest";
import { drawPiece } from "../src/gallery-core";
import { GALLERY_TEXT } from "../src/gallery-text";
import { styleDefects } from "./helpers/text-rules";

// Feature: polish, Properties 7, 9 and 10 (the Node part). Validates: Requirements 6.2, 6.3, 6.4, 6.5, 7.3
const LOOKS = [
  ["everyday", everydaySkin],
  ["Halloween", halloweenSkin],
] as const;

const inked = (data: Uint8Array): boolean => data.some((byte) => byte !== 0);

describe("drawing one piece", () => {
  for (const definition of COMPONENTS) {
    for (const [look, skin] of LOOKS) {
      test(`Property 10: ${definition.name} in the ${look} look fits the paper, has ink, and is the same twice`, () => {
        const first = drawPiece(definition, skin, GENERIC_58MM);
        const second = drawPiece(definition, skin, GENERIC_58MM);
        if (!first.ok || !second.ok) throw new Error(first.ok ? (second as { message: string }).message : first.message);
        expect(first.bitmap.width).toBe(GENERIC_58MM.printer.printHeadWidth);
        expect(inked(first.bitmap.data)).toBe(true);
        expect(Buffer.from(first.bitmap.data).equals(Buffer.from(second.bitmap.data))).toBe(true);
      });
    }
  }

  test("Property 7: a piece that cannot be drawn gives a plain failure and does not throw", () => {
    const broken: ComponentDefinition = { ...COMPONENTS[0]!, sample: { notAField: 1 } };
    const result = drawPiece(broken, everydaySkin, GENERIC_58MM);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).not.toBe("");
      expect(styleDefects(result.message)).toEqual([]);
    }
  });
});

describe("the words", () => {
  test("Property 9: every string of the gallery's words passes the site's style rules", () => {
    for (const [key, text] of Object.entries(GALLERY_TEXT)) expect(styleDefects(text), key).toEqual([]);
  });
});
