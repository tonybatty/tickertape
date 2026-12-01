import { PROFILE_80MM } from "@tickertape/core";
import { describe, expect, test } from "vitest";
import { FAILURE_REASONS, toEscposProfile, type FailureReason, type Transport } from "../src/index.js";

// Requirements 2.1, 2.2, 2.6

describe("the Transport contract", () => {
  test("the five Failure_Reasons exist as a list", () => {
    expect([...FAILURE_REASONS]).toEqual(["in-use", "unplugged", "write-failed", "wrong-device", "draw-failed"]);
  });

  test("a Transport made by hand type-checks and answers", async () => {
    const reasons: FailureReason[] = [...FAILURE_REASONS];
    const transport: Transport = {
      id: "screen",
      open: async () => ({ ok: true }),
      send: async (chunk) => (chunk.length > 0 ? { ok: true } : { ok: false, reason: reasons[0]!, acceptedBytes: 0 }),
      close: async () => {},
    };
    expect(await transport.open()).toEqual({ ok: true });
    expect(await transport.send(new Uint8Array([1]))).toEqual({ ok: true });
    expect(await transport.send(new Uint8Array(0))).toEqual({ ok: false, reason: "in-use", acceptedBytes: 0 });
  });

  test("toEscposProfile of PROFILE_80MM names escpos-raster and leaves PROFILE_80MM alone", () => {
    const converted = toEscposProfile(PROFILE_80MM);
    expect(converted.ok).toBe(true);
    if (!converted.ok) return;
    expect(converted.profile.driver).toBe("escpos-raster");
    expect(PROFILE_80MM.driver).toBe("png");
  });

  test("toEscposProfile fails on a profile that does not validate", () => {
    const converted = toEscposProfile({ ...PROFILE_80MM, name: "" });
    expect(converted.ok).toBe(false);
    if (!converted.ok) expect(converted.error.code).toBe("invalid-profile");
  });
});
