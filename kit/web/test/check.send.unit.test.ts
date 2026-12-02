import { describe, expect, test } from "vitest";
import { USB_VENDORS, findDevice } from "../src/index.js";
import { FAILURE_LINES, buildCheckBytes, sendCheck, type CheckFailure, type CheckKind } from "../check/check.js";
import { createFakeClock } from "./fake-clock.js";
import { createFakeUsb, type FakeDeviceSpec, type FakeUsbOptions } from "./fake-usb.js";

// Feature: printer-check, Properties 10, 11 and 12
// Validates: Requirements 2.1 to 2.6, 5.3

const PRINTER: FakeDeviceSpec = { vendorId: 0x1234, productId: 0x5678, interfaceClass: 7, known: true };
const OTHER: FakeDeviceSpec = { vendorId: 0x7001, productId: 1, interfaceClass: 3, known: true };

function fake(over: Partial<Omit<FakeUsbOptions, "clock">> = {}) {
  return createFakeUsb({ devices: [PRINTER], chooser: "pick-first", claim: "ok", ...over, clock: createFakeClock() });
}

const KINDS: CheckKind[] = ["ruler", "full-cut", "partial-cut"];

describe("sending a check over the fake USB device", () => {
  test.each(KINDS)("Property 10: %s sends exactly the bytes that were built", async (kind) => {
    for (const width of [512, 576]) {
      const f = fake();
      const outcome = await sendCheck({ usb: f.usb, kind, width, anyDevice: false });
      const built = buildCheckBytes(kind, width);
      if (!built.ok) throw new Error(built.error.message);
      expect(outcome).toEqual({ ok: true, bytes: built.bytes.length });
      expect(Array.from(f.received())).toEqual(Array.from(built.bytes));
      expect(f.log).toContain("close");
    }
  });

  test("Property 11: a refused claim is in-use", async () => {
    const outcome = await sendCheck({ usb: fake({ claim: "refuse" }).usb, kind: "ruler", width: 576, anyDevice: false });
    expect(outcome).toEqual({ ok: false, reason: "in-use" });
  });

  test("Property 11: a refused open is in-use", async () => {
    const outcome = await sendCheck({ usb: fake({ open: "refuse" }).usb, kind: "ruler", width: 576, anyDevice: false });
    expect(outcome).toEqual({ ok: false, reason: "in-use" });
  });

  test("Property 11: a cancelled chooser is no-printer-chosen", async () => {
    const outcome = await sendCheck({ usb: fake({ devices: [{ ...PRINTER, known: false }], chooser: "cancel" }).usb, kind: "full-cut", width: 576, anyDevice: false });
    expect(outcome).toEqual({ ok: false, reason: "no-printer-chosen" });
  });

  test("Property 11: a device with no OUT endpoint is wrong-device", async () => {
    const outcome = await sendCheck({ usb: fake({ devices: [{ ...PRINTER, outEndpoint: false }] }).usb, kind: "ruler", width: 576, anyDevice: false });
    expect(outcome).toEqual({ ok: false, reason: "wrong-device" });
  });

  test("Property 11: a cable pulled part way through is unplugged", async () => {
    const outcome = await sendCheck({ usb: fake({ dropAfterBytes: 2000 }).usb, kind: "ruler", width: 576, anyDevice: false });
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(["unplugged", "write-failed"]).toContain(outcome.reason);
  });

  test("Property 11: every failure has plain sentences and no raw error text", () => {
    const reasons = Object.keys(FAILURE_LINES) as CheckFailure[];
    expect(reasons.sort()).toEqual(["draw-failed", "in-use", "no-printer-chosen", "unplugged", "write-failed", "wrong-device"]);
    for (const reason of reasons) {
      expect(FAILURE_LINES[reason].length).toBeGreaterThan(0);
      for (const line of FAILURE_LINES[reason]) expect(line, reason).not.toMatch(/Error|DOMException|NetworkError|SecurityError|stack|undefined|null|[\u2013\u2014]/);
    }
    expect(FAILURE_LINES["in-use"].join(" ")).toMatch(/Windows/);
    expect(FAILURE_LINES["in-use"].join(" ")).toMatch(/Linux/);
    expect(FAILURE_LINES["no-printer-chosen"].join(" ")).toMatch(/not a fault/);
  });

  test("a width the profile does not allow is draw-failed and sends nothing", async () => {
    const f = fake();
    expect(await sendCheck({ usb: f.usb, kind: "ruler", width: 500, anyDevice: false })).toEqual({ ok: false, reason: "draw-failed" });
    expect(f.received().length).toBe(0);
  });
});

describe("finding the device for the report", () => {
  test("Property 12: a device that is not a printer and not a listed maker needs 'Show all USB devices'", async () => {
    expect(USB_VENDORS.some((v) => v.vendorId === OTHER.vendorId)).toBe(false);
    const withoutAny = await findDevice(fake({ devices: [OTHER] }).usb, { anyDevice: false });
    expect(withoutAny).toEqual({ ok: false, reason: "no-printer-chosen" });
    const withAny = await findDevice(fake({ devices: [OTHER] }).usb, { anyDevice: true });
    expect(withAny.ok).toBe(true);
  });

  test("the same flag makes sendCheck reuse a device found with Show all USB devices", async () => {
    const f = fake({ devices: [{ ...OTHER, known: false }] });
    const found = await findDevice(f.usb, { anyDevice: true });
    expect(found.ok).toBe(true);
    const outcome = await sendCheck({ usb: f.usb, kind: "full-cut", width: 576, anyDevice: true });
    expect(outcome.ok).toBe(true);
    expect(f.log.filter((line) => line.startsWith("requestDevice")).length).toBe(1);
  });
});
