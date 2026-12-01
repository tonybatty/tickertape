import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { detectSupport } from "../src/index.js";

// Feature: browser-printing, Property 24: Only a browser that can print is offered a printer
// Validates: Requirement 14.1. The controlsVisible part is tested in task 13.

describe("Property 24: Only a browser that can print is offered a printer", () => {
  test("canPrint is true only with usb present and isSecureContext true, and it never throws", () => {
    const anything = fc.anything();
    const env = fc.record(
      {
        usb: fc.oneof(fc.constant(undefined), fc.constant(null), anything),
        isSecureContext: fc.oneof(fc.constant(undefined), fc.boolean(), anything as fc.Arbitrary<any>),
      },
      { requiredKeys: [] },
    );
    fc.assert(
      fc.property(fc.oneof(env, anything as fc.Arbitrary<any>), (value) => {
        const result = detectSupport(value);
        const expected =
          typeof value === "object" &&
          value !== null &&
          value.usb !== undefined &&
          value.usb !== null &&
          value.isSecureContext === true;
        expect(result.canPrint).toBe(expected);
      }),
      { numRuns: 200 },
    );
  });

  test("a getter that throws gives false and not a throw", () => {
    const env = {
      get usb(): unknown {
        throw new Error("blocked");
      },
      isSecureContext: true,
    };
    expect(detectSupport(env)).toEqual({ canPrint: false });
  });

  test("the usual cases", () => {
    expect(detectSupport({ usb: {}, isSecureContext: true }).canPrint).toBe(true);
    expect(detectSupport({ usb: {}, isSecureContext: false }).canPrint).toBe(false);
    expect(detectSupport({ isSecureContext: true }).canPrint).toBe(false);
    expect(detectSupport({}).canPrint).toBe(false);
  });
});
