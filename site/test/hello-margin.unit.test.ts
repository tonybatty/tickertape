import { GENERIC_58MM, withPrintWidth } from "@tickertape/web";
import { describe, expect, test } from "vitest";
import { makeHello } from "../src/hello-receipt";

// Feature: ticket-and-site-finish, Property 4: The hello receipt has margins. Validates: Requirement 5
// The Story dispenser receipt keeps 12 dots (one cell) of paper at each side of its text, so the hello receipt keeps at least 12.
const STORY_MARGIN = 12;
const wide = withPrintWidth(GENERIC_58MM, 576);
if (!wide.ok) throw new Error("no 80 mm profile");

describe("the hello receipt's side margins", () => {
  for (const [name, device] of [["58 mm", GENERIC_58MM], ["80 mm", wide.profile]] as const) {
    test(`no mark is closer than ${STORY_MARGIN} dots to the paper edge at ${name}`, () => {
      const hello = makeHello(device);
      if (!hello.ok) throw new Error(`${hello.step}: ${hello.message}`);
      const { width, height, data } = hello.bitmap;
      let left = width;
      let right = width;
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          if (((data[y * (width / 8) + (x >> 3)]! >> (7 - (x & 7))) & 1) === 1) {
            left = Math.min(left, x);
            right = Math.min(right, width - 1 - x);
          }
        }
      }
      expect(left).toBeGreaterThanOrEqual(STORY_MARGIN);
      expect(right).toBeGreaterThanOrEqual(STORY_MARGIN);
    });
  }
});
