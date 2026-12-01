import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { findDevice, findEndpoint } from "../src/usb-find.js";
import { USB_VENDORS } from "../src/usb-vendors.js";
import type { UsbDeviceLike } from "../src/index.js";
import { createFakeClock } from "./fake-clock.js";
import { createFakeUsb, type FakeDeviceSpec } from "./fake-usb.js";

// Feature: browser-printing, Property 18: Finding a printer follows the order
// Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.6

type Kind = "class7" | "listed" | "other";
const RANK: Record<Kind, number> = { class7: 0, listed: 1, other: 2 };
const LISTED_ID = USB_VENDORS[0]!.vendorId;

function spec(kind: Kind, index: number, known: boolean): FakeDeviceSpec {
  return {
    vendorId: kind === "listed" ? LISTED_ID : 0x7000 + index,
    productId: index,
    interfaceClass: kind === "class7" ? 7 : 3,
    known,
  };
}

const arbKind = fc.constantFrom<Kind>("class7", "listed", "other");

function expectedFilters(anyDevice: boolean) {
  return anyDevice ? [] : [{ classCode: 7 }, ...USB_VENDORS.map((v) => ({ vendorId: v.vendorId }))];
}

describe("findDevice", () => {
  test("Property 18: Finding a printer follows the order, a known device is reused without a chooser, best rank first", async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(arbKind, { minLength: 1, maxLength: 8 }), fc.boolean(), async (kinds, anyDevice) => {
        const devices = kinds.map((k, i) => spec(k, i, true));
        const fake = createFakeUsb({ devices, chooser: "cancel", claim: "ok", clock: createFakeClock() });
        const result = await findDevice(fake.usb, { anyDevice });
        const usable = kinds.map((k, i) => ({ k, i })).filter((d) => anyDevice || d.k !== "other");
        if (usable.length > 0) {
          const best = Math.min(...usable.map((d) => RANK[d.k]));
          const first = usable.find((d) => RANK[d.k] === best)!;
          expect(result.ok).toBe(true);
          if (result.ok) expect(result.device.productId).toBe(first.i);
          expect(fake.log.some((l) => l.startsWith("requestDevice"))).toBe(false);
        } else {
          const requests = fake.log.filter((l) => l.startsWith("requestDevice"));
          expect(requests).toEqual([`requestDevice:${JSON.stringify(expectedFilters(false))}`]);
          expect(result).toEqual({ ok: false, reason: "no-printer-chosen" });
        }
      }),
      { numRuns: 100 },
    );
  });

  test("Property 18: Finding a printer follows the order, with none known it asks once, with the class filter first, then one vendor filter each", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(arbKind, { maxLength: 6 }),
        arbKind,
        fc.constantFrom<"pick-first" | "cancel">("pick-first", "cancel"),
        fc.boolean(),
        async (knownKinds, unknownKind, chooser, anyDevice) => {
          // Known devices that the finder may not use: only `other` ones without anyDevice.
          const known = anyDevice ? [] : knownKinds.map((_k, i) => spec("other", i, true));
          const unknown = spec(unknownKind, 100, false);
          const devices = [...known, unknown];
          const fake = createFakeUsb({ devices, chooser, claim: "ok", clock: createFakeClock() });
          const result = await findDevice(fake.usb, { anyDevice });
          const requests = fake.log.filter((l) => l.startsWith("requestDevice"));
          expect(requests).toEqual([`requestDevice:${JSON.stringify(expectedFilters(anyDevice))}`]);
          if (chooser === "cancel") {
            expect(result).toEqual({ ok: false, reason: "no-printer-chosen" });
            return;
          }
          const matching = devices.filter((d) => anyDevice || d.interfaceClass === 7 || d.vendorId === LISTED_ID);
          if (matching.length === 0) expect(result).toEqual({ ok: false, reason: "no-printer-chosen" });
          else {
            expect(result.ok).toBe(true);
            if (result.ok) expect(result.device.productId).toBe(matching[0]!.productId);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  test("an empty filter list is sent only with anyDevice", async () => {
    for (const anyDevice of [false, true]) {
      const fake = createFakeUsb({ devices: [], chooser: "cancel", claim: "ok", clock: createFakeClock() });
      await findDevice(fake.usb, { anyDevice });
      const sent = fake.log.find((l) => l.startsWith("requestDevice"))!;
      expect(sent === "requestDevice:[]").toBe(anyDevice);
    }
  });

  test("a device with no OUT endpoint gives wrong-device, known or chosen", async () => {
    const noOut = { vendorId: 1, productId: 1, interfaceClass: 7, outEndpoint: false };
    for (const known of [true, false]) {
      const fake = createFakeUsb({ devices: [{ ...noOut, known }], chooser: "pick-first", claim: "ok", clock: createFakeClock() });
      expect(await findDevice(fake.usb, { anyDevice: false })).toEqual({ ok: false, reason: "wrong-device" });
    }
  });

  test("getDevices and requestDevice that throw give no-printer-chosen and never throw out", async () => {
    const usb = {
      getDevices: () => Promise.reject(new Error("no")),
      requestDevice: () => Promise.reject(new Error("no")),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    };
    expect(await findDevice(usb, { anyDevice: false })).toEqual({ ok: false, reason: "no-printer-chosen" });
  });
});

function device(interfaces: { n: number; cls: number; eps: { n: number; dir: "in" | "out"; type: "bulk" | "interrupt" }[] }[]): UsbDeviceLike {
  return {
    vendorId: 1,
    productId: 1,
    configuration: null,
    configurations: [
      {
        configurationValue: 1,
        interfaces: interfaces.map((i) => ({
          interfaceNumber: i.n,
          alternates: [{ interfaceClass: i.cls, endpoints: i.eps.map((e) => ({ endpointNumber: e.n, direction: e.dir, type: e.type })) }],
        })),
      },
    ],
    open: async () => undefined,
    selectConfiguration: async () => undefined,
    claimInterface: async () => undefined,
    transferOut: async () => ({ status: "ok", bytesWritten: 0 }),
    close: async () => undefined,
  };
}

describe("findEndpoint", () => {
  test("takes the first class 7 interface that has an OUT endpoint", () => {
    const d = device([
      { n: 0, cls: 3, eps: [{ n: 1, dir: "out", type: "bulk" }] },
      { n: 1, cls: 7, eps: [{ n: 2, dir: "in", type: "bulk" }] },
      { n: 2, cls: 7, eps: [{ n: 3, dir: "out", type: "bulk" }] },
    ]);
    expect(findEndpoint(d)).toEqual({ interfaceNumber: 2, endpointNumber: 3 });
  });

  test("otherwise takes the first interface with a bulk OUT endpoint", () => {
    const d = device([
      { n: 0, cls: 3, eps: [{ n: 1, dir: "out", type: "interrupt" }] },
      { n: 1, cls: 255, eps: [{ n: 4, dir: "out", type: "bulk" }] },
    ]);
    expect(findEndpoint(d)).toEqual({ interfaceNumber: 1, endpointNumber: 4 });
  });

  test("returns null when there is none", () => {
    expect(findEndpoint(device([{ n: 0, cls: 7, eps: [{ n: 1, dir: "in", type: "bulk" }] }]))).toBeNull();
    expect(findEndpoint(device([]))).toBeNull();
  });
});
