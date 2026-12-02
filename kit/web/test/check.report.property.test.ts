import fc from "fast-check";
import { describe, expect, test } from "vitest";
import type { UsbAlternateLike, UsbConfigurationLike, UsbDeviceLike } from "../src/index.js";
import { describeDevice, reportLines } from "../check/check.js";

// Feature: printer-check, Properties 8 and 9
// Validates: Requirements 1.1 to 1.4

const byte = fc.integer({ min: 0, max: 255 });

const arbEndpoint = fc.record({
  endpointNumber: fc.integer({ min: 1, max: 15 }),
  direction: fc.constantFrom<"in" | "out">("in", "out"),
  type: fc.constantFrom<"bulk" | "interrupt" | "isochronous">("bulk", "interrupt", "isochronous"),
});

// Each optional field is present or left out, as a real device may do.
const arbAlternate: fc.Arbitrary<UsbAlternateLike> = fc
  .record({
    interfaceClass: byte,
    sub: fc.option(byte, { nil: undefined }),
    proto: fc.option(byte, { nil: undefined }),
    setting: fc.option(fc.integer({ min: 0, max: 3 }), { nil: undefined }),
    endpoints: fc.array(arbEndpoint, { maxLength: 4 }),
  })
  .map(({ interfaceClass, sub, proto, setting, endpoints }) => ({
    interfaceClass,
    ...(sub !== undefined ? { interfaceSubclass: sub } : {}),
    ...(proto !== undefined ? { interfaceProtocol: proto } : {}),
    ...(setting !== undefined ? { alternateSetting: setting } : {}),
    endpoints,
  }));

const arbConfiguration: fc.Arbitrary<UsbConfigurationLike> = fc.record({
  configurationValue: fc.integer({ min: 1, max: 3 }),
  interfaces: fc.array(
    fc.record({ interfaceNumber: fc.integer({ min: 0, max: 5 }), alternates: fc.array(arbAlternate, { maxLength: 2 }) }),
    { maxLength: 3 },
  ),
});

const arbName = fc.option(fc.constantFrom("", "  ", "MUNBYN", "Printer 001"), { nil: undefined });

const arbDevice: fc.Arbitrary<UsbDeviceLike> = fc
  .record({
    vendorId: fc.integer({ min: 0, max: 0xffff }),
    productId: fc.integer({ min: 0, max: 0xffff }),
    manufacturerName: arbName,
    productName: arbName,
    configurations: fc.array(arbConfiguration, { maxLength: 2 }),
    selected: fc.boolean(),
  })
  .map(({ vendorId, productId, manufacturerName, productName, configurations, selected }) => ({
    vendorId,
    productId,
    ...(manufacturerName !== undefined ? { manufacturerName } : {}),
    ...(productName !== undefined ? { productName } : {}),
    configuration: selected ? (configurations[0] ?? null) : null,
    configurations,
    open: async () => {},
    selectConfiguration: async () => {},
    claimInterface: async () => {},
    transferOut: async () => ({ status: "ok" as const, bytesWritten: 0 }),
    close: async () => {},
  }));

const hex4 = (n: number) => `0x${n.toString(16).padStart(4, "0")}`;
const hex2 = (n: number) => `0x${n.toString(16).padStart(2, "0")}`;

describe("the device report", () => {
  test("Property 8: the report names the IDs, every interface and every endpoint", () => {
    fc.assert(
      fc.property(arbDevice, (device) => {
        const text = reportLines(describeDevice(device)).join("\n");
        expect(text).toContain(`Maker ID: ${hex4(device.vendorId)}`);
        expect(text).toContain(`Product ID: ${hex4(device.productId)}`);
        for (const config of device.configurations) {
          expect(text).toContain(`Configuration ${config.configurationValue}`);
          for (const face of config.interfaces) {
            for (const alt of face.alternates) {
              const sub = alt.interfaceSubclass === undefined ? "not given" : hex2(alt.interfaceSubclass);
              const proto = alt.interfaceProtocol === undefined ? "not given" : hex2(alt.interfaceProtocol);
              expect(text).toContain(`Interface ${face.interfaceNumber}, `);
              expect(text).toContain(`class ${hex2(alt.interfaceClass)}`);
              expect(text).toContain(`subclass ${sub}, protocol ${proto}`);
              for (const e of alt.endpoints) expect(text).toContain(`Endpoint ${e.endpointNumber}: ${e.direction}, ${e.type}`);
            }
          }
        }
      }),
      { numRuns: 100 },
    );
  });

  test("Property 9: no line shows undefined or null, and a missing item reads 'not given'", () => {
    fc.assert(
      fc.property(arbDevice, (device) => {
        const lines = reportLines(describeDevice(device));
        for (const line of lines) expect(line).not.toMatch(/undefined|null|NaN/);
        const text = lines.join("\n");
        if (device.productName === undefined || device.productName.trim() === "") expect(text).toContain("Product name: not given");
        if (device.manufacturerName === undefined || device.manufacturerName.trim() === "") expect(text).toContain("Maker name: not given");
      }),
      { numRuns: 100 },
    );
  });

  test("a printer class interface is named as a printer", () => {
    const device = { vendorId: 0x04b8, productId: 0x0e15, configuration: null, configurations: [{ configurationValue: 1, interfaces: [{ interfaceNumber: 0, alternates: [{ interfaceClass: 7, interfaceSubclass: 1, interfaceProtocol: 2, endpoints: [{ endpointNumber: 1, direction: "out" as const, type: "bulk" as const }] }] }] }] } as unknown as UsbDeviceLike;
    const lines = reportLines(describeDevice(device));
    expect(lines).toContain("Maker ID: 0x04b8");
    expect(lines).toContain("  Interface 0, setting not given: class 0x07 (printer), subclass 0x01, protocol 0x02");
    expect(lines).toContain("    Endpoint 1: out, bulk, packet size not given");
  });
});
