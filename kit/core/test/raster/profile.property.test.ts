import fc from "fast-check";
import { expect, test } from "vitest";
import { DEFAULT_BAND_ROWS, DEFAULT_TEAR_FEED_MM, validateDeviceProfile, type DeviceProfile } from "../../src/raster/profile.js";
import { rasterProfileArbitrary } from "./render.helpers.js";

const deviceProfileArbitrary: fc.Arbitrary<DeviceProfile> = fc
  .record({
    printer: rasterProfileArbitrary,
    driver: fc.constantFrom("escpos-raster" as const, "png" as const),
    cutter: fc.constantFrom("full" as const, "partial" as const, "none" as const),
    transport: fc.option(fc.constantFrom("usb", "bluetooth", "network"), { nil: undefined }),
    escpos: fc.option(
      fc.record({
        bandRows: fc.option(fc.integer({ min: 1, max: 65535 }), { nil: undefined }),
        tearFeedMm: fc.option(fc.integer({ min: 0, max: 40 }), { nil: undefined }),
        drawerOff: fc.option(fc.array(fc.integer({ min: 0, max: 255 }), { maxLength: 6 }), { nil: undefined }),
      }),
      { nil: undefined },
    ),
  })
  .map(({ printer, driver, cutter, transport, escpos }) => {
    const profile: DeviceProfile = { name: "test", printer, driver, cutter };
    if (transport !== undefined) profile.transport = transport;
    if (escpos !== undefined) {
      profile.escpos = {};
      if (escpos.bandRows !== undefined) profile.escpos.bandRows = escpos.bandRows;
      if (escpos.tearFeedMm !== undefined) profile.escpos.tearFeedMm = escpos.tearFeedMm;
      if (escpos.drawerOff !== undefined) profile.escpos.drawerOff = escpos.drawerOff;
    }
    return profile;
  });

/** Each breaker puts exactly one field out of range, and names the field the failure must carry. */
const breakers: readonly { field: string; apply: (p: DeviceProfile) => DeviceProfile }[] = [
  { field: "name", apply: (p) => ({ ...p, name: "" }) },
  { field: "driver", apply: (p) => ({ ...p, driver: "star" as never }) },
  { field: "cutter", apply: (p) => ({ ...p, cutter: "guillotine" as never }) },
  { field: "transport", apply: (p) => ({ ...p, transport: "" }) },
  { field: "escpos.bandRows", apply: (p) => ({ ...p, escpos: { ...p.escpos, bandRows: 0 } }) },
  { field: "escpos.bandRows", apply: (p) => ({ ...p, escpos: { ...p.escpos, bandRows: 1.5 } }) },
  { field: "escpos.bandRows", apply: (p) => ({ ...p, escpos: { ...p.escpos, bandRows: 65536 } }) },
  { field: "escpos.tearFeedMm", apply: (p) => ({ ...p, escpos: { ...p.escpos, tearFeedMm: -1 } }) },
  { field: "escpos.tearFeedMm", apply: (p) => ({ ...p, escpos: { ...p.escpos, tearFeedMm: Number.NaN } }) },
  { field: "escpos.drawerOff", apply: (p) => ({ ...p, escpos: { ...p.escpos, drawerOff: [256] } }) },
  { field: "escpos.drawerOff", apply: (p) => ({ ...p, escpos: { ...p.escpos, drawerOff: [-1] } }) },
  { field: "escpos.drawerOff", apply: (p) => ({ ...p, escpos: { ...p.escpos, drawerOff: [1.5] } }) },
  { field: "printer.paperWidth", apply: (p) => ({ ...p, printer: { ...p.printer, paperWidth: 100 } }) },
  { field: "printer.dotsPerMm", apply: (p) => ({ ...p, printer: { ...p.printer, dotsPerMm: 0 } }) },
  { field: "printer.bandLimit", apply: (p) => ({ ...p, printer: { ...p.printer, bandLimit: -1 } }) },
  { field: "printer.cutterMm", apply: (p) => ({ ...p, printer: { ...p.printer, cutterMm: -3 } }) },
  { field: "printer.printHeadWidth", apply: (p) => ({ ...p, printer: { ...p.printer, printHeadWidth: p.printer.paperWidth - 1 } }) },
  { field: "printer.contentWidth", apply: (p) => ({ ...p, printer: { ...p.printer, contentWidth: p.printer.paperWidth + 1 } }) },
  { field: "printer.qrModuleDots", apply: (p) => ({ ...p, printer: { ...p.printer, qrModuleDots: 0 } }) },
];

// Feature: raster-encoding, Property 20: A Device_Profile names its first bad field
test("Property 20: one field out of range fails and names that field", () => {
  fc.assert(
    fc.property(deviceProfileArbitrary, fc.constantFrom(...breakers), (profile, breaker) => {
      const result = validateDeviceProfile(breaker.apply(profile));
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe("invalid-device-profile");
        expect(result.error.field).toBe(breaker.field);
      }
    }),
    { numRuns: 100 },
  );
});

test("Property 20: a valid profile passes, and an omitted escpos gets the defaults", () => {
  fc.assert(
    fc.property(deviceProfileArbitrary, (profile) => {
      const result = validateDeviceProfile(profile);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.profile.escpos.bandRows).toBe(profile.escpos?.bandRows ?? DEFAULT_BAND_ROWS);
      expect(result.profile.escpos.tearFeedMm).toBe(profile.escpos?.tearFeedMm ?? DEFAULT_TEAR_FEED_MM);
      expect(result.profile.escpos.drawerOff).toEqual(profile.escpos?.drawerOff ?? []);
      expect(result.profile.driver).toBe(profile.driver);
      expect(result.profile.cutter).toBe(profile.cutter);
      expect(result.profile.transport).toBe(profile.transport);
    }),
    { numRuns: 100 },
  );
  const { escpos: _omitted, ...bare } = { name: "x", printer: deviceProfileArbitraryExample(), driver: "png", cutter: "none" } as DeviceProfile;
  const result = validateDeviceProfile(bare as DeviceProfile);
  expect(result.ok && result.profile.escpos).toEqual({ bandRows: 255, tearFeedMm: 10, drawerOff: [], headFeedMm: 0, tailFeedMm: 0 });
});

function deviceProfileArbitraryExample(): DeviceProfile["printer"] {
  return fc.sample(rasterProfileArbitrary, 1)[0]!;
}
