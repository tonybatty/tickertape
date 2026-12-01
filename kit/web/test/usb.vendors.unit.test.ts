import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { USB_VENDORS } from "../src/usb-vendors.js";

// Requirements 12.5, 12.7. The nine IDs are the ones in the design table.

const EXPECTED = [0x04b8, 0x1504, 0x1d90, 0x2730, 0x0dd4, 0x154f, 0x0416, 0x0fe6, 0x28e9];

describe("USB_VENDORS", () => {
  test("each entry has a whole vendor ID, a maker and an evidence note", () => {
    for (const entry of USB_VENDORS) {
      expect(Number.isInteger(entry.vendorId)).toBe(true);
      expect(entry.vendorId).toBeGreaterThan(0);
      expect(entry.vendorId).toBeLessThanOrEqual(0xffff);
      expect(entry.maker.trim().length).toBeGreaterThan(0);
      expect(entry.evidence.trim().length).toBeGreaterThan(0);
    }
  });

  test("no ID is listed twice", () => {
    const ids = USB_VENDORS.map((v) => v.vendorId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("the IDs are exactly the nine in the design table", () => {
    expect([...USB_VENDORS.map((v) => v.vendorId)].sort((a, b) => a - b)).toEqual([...EXPECTED].sort((a, b) => a - b));
  });

  test("the file says the IDs are best-known and not proven", () => {
    const text = readFileSync(new URL("../src/usb-vendors.ts", import.meta.url), "utf8");
    expect(text).toMatch(/best-known and not proven/);
  });

  test("no entry is a MUNBYN ID", () => {
    for (const entry of USB_VENDORS) {
      expect(`${entry.maker} ${entry.evidence}`.toLowerCase()).not.toContain("munbyn");
    }
  });
});
