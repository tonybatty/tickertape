// Feature: real-paper, Property 8. Every kind of text on a story receipt has capitals 9 dots tall or more.
import { MIN_CAP_DOTS, measureType } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { SET_TEXT } from "../src/receipt/supplement.js";

describe("story receipt text", () => {
  for (const { name, face, size, smallCaps } of SET_TEXT) {
    it(`${name} has capitals of ${MIN_CAP_DOTS} dots or more, so it prints the same on 58 and 80 mm paper`, () => {
      const measured = measureType(face, "H", { size, smallCaps: smallCaps === true });
      expect(measured.ok && measured.above).toBeGreaterThanOrEqual(MIN_CAP_DOTS);
    });
  }
});
