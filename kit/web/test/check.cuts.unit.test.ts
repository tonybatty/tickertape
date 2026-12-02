import { escposDriver } from "@tickertape/core";
import { describe, expect, test } from "vitest";
import { MUNBYN_ITPP047, toEscposProfile } from "../src/index.js";
import { PARTIAL_SLIP_A, PARTIAL_SLIP_B, buildCheckBytes, checkProfile, slipHeight } from "../check/check.js";

// Feature: printer-check, Properties 5, 6 and 7
// Validates: Requirements 4.1 to 4.4

function find(bytes: Uint8Array, pattern: number[]): number[] {
  const at: number[] = [];
  for (let i = 0; i + pattern.length <= bytes.length; i++) if (pattern.every((v, k) => bytes[i + k] === v)) at.push(i);
  return at;
}

function build(kind: "full-cut" | "partial-cut", width: number): Uint8Array {
  const built = buildCheckBytes(kind, width);
  if (!built.ok) throw new Error(built.error.message);
  return built.bytes;
}

describe("the cut tests", () => {
  test.each([512, 576])("Property 5: the full cut test cuts once, fully, at %i dots", (width) => {
    const bytes = build("full-cut", width);
    expect(Array.from(bytes.slice(-3))).toEqual([0x1d, 0x56, 0x00]);
    expect(find(bytes, [0x1d, 0x56, 0x42])).toEqual([]);
    expect(find(bytes, [0x1d, 0x56, 0x01])).toEqual([]);
    expect(find(bytes, [0x1d, 0x56, 0x00]).length).toBe(1);
  });

  test.each([512, 576])("Property 6: the partial cut test has GS V 66 0 once and ends with GS V 1, at %i dots", (width) => {
    const bytes = build("partial-cut", width);
    expect(Array.from(bytes.slice(-3))).toEqual([0x1d, 0x56, 0x01]);
    const mid = find(bytes, [0x1d, 0x56, 0x42, 0x00]);
    expect(mid.length).toBe(1);
    expect(find(bytes, [0x1d, 0x56, 0x00])).toEqual([]);

    const profile = checkProfile("partial-cut", width);
    if (!profile.ok) throw new Error(profile.error.message);
    const device = toEscposProfile(profile.profile);
    if (!device.ok) throw new Error(device.error.message);
    const decoded = escposDriver.decode(bytes, device.profile);
    if (!decoded.ok) throw new Error(decoded.error.message);
    expect(decoded.receipts.length).toBe(1);
    const rows = decoded.receipts[0]!.partialCutRows ?? [];
    expect(rows.length).toBe(1);
    // The cut is exactly where the first slip ends, and the second slip fills the rest.
    expect(rows[0]!).toBe(slipHeight(PARTIAL_SLIP_A));
    expect(decoded.receipts[0]!.bitmap.height).toBe(slipHeight(PARTIAL_SLIP_A) + slipHeight(PARTIAL_SLIP_B));
  });

  test("Property 7: building every check leaves MUNBYN_ITPP047 as it was", () => {
    for (const kind of ["ruler", "full-cut", "partial-cut"] as const) for (const width of [512, 576]) buildCheckBytes(kind, width);
    expect(MUNBYN_ITPP047.cutter).toBe("full");
    expect(MUNBYN_ITPP047.printer.partialCut).not.toBe(true);
    const copy = checkProfile("partial-cut", 576);
    if (!copy.ok) throw new Error(copy.error.message);
    expect(copy.profile.cutter).toBe("partial");
    expect(copy.profile).not.toBe(MUNBYN_ITPP047);
  });

  test("a width the profile does not allow gives an error and no bytes", () => {
    const built = buildCheckBytes("ruler", 500);
    expect(built.ok).toBe(false);
  });
});
