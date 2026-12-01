import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { getDriver } from "../../src/raster/drivers.js";
import { PROFILE_58MM, validateDeviceProfile, type DriverId } from "../../src/raster/profile.js";
import { bitmapArbitrary } from "./escpos.helpers.js";

const ids: DriverId[] = ["escpos-raster", "png"];

function profileFor(driver: DriverId, cutter: "full" | "partial" | "none") {
  const checked = validateDeviceProfile({ ...PROFILE_58MM, driver, cutter });
  if (!checked.ok) throw new Error(checked.error.message);
  return checked.profile;
}

// Feature: raster-encoding, Property 19: Both Drivers meet one contract
describe.each(ids)("Property 19: the %s Driver", (id) => {
  const fetched = getDriver(id);
  if (!fetched.ok) throw new Error("driver missing");
  const { driver } = fetched;

  test("has the id it was fetched by", () => {
    expect(driver.id).toBe(id);
  });

  test("encodes and decodes the same input to the same output, leaves its inputs alone and never throws", () => {
    fc.assert(
      fc.property(
        fc.array(bitmapArbitrary(384, 40), { minLength: 1, maxLength: 3 }),
        fc.constantFrom("full" as const, "partial" as const, "none" as const),
        (receipts, cutter) => {
          const profile = profileFor(id, cutter);
          const job = { receipts };
          const jobBefore = structuredClone(job);
          const profileBefore = structuredClone(profile);

          const first = driver.encode(job, profile);
          const second = driver.encode(job, profile);
          expect(second).toEqual(first);
          expect(job).toEqual(jobBefore);
          expect(profile).toEqual(profileBefore);
          expect(first.ok).toBe(true);
          if (!first.ok) return;

          const bytes = first.outputs[0]!;
          const before = Uint8Array.from(bytes);
          const decodedA = driver.decode(bytes, profile);
          const decodedB = driver.decode(bytes, profile);
          expect(decodedB).toEqual(decodedA);
          expect(bytes).toEqual(before);
          expect(typeof decodedA.ok).toBe("boolean");
        },
      ),
      { numRuns: 100 },
    );
  });

  test("returns a Result and never throws for any bytes or any job", () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 100 }), fc.array(fc.anything(), { maxLength: 3 }), (bytes, junk) => {
        const profile = profileFor(id, "full");
        const decoded = driver.decode(bytes, profile);
        expect(typeof decoded.ok).toBe("boolean");
        const encoded = driver.encode({ receipts: junk as never }, profile);
        expect(typeof encoded.ok).toBe("boolean");
        if (!encoded.ok) expect(typeof encoded.error.code).toBe("string");
      }),
      { numRuns: 100 },
    );
  });
});

test("Property 19: an unknown id returns unknown-driver", () => {
  fc.assert(
    fc.property(fc.string().filter((s) => !ids.includes(s as DriverId)), (id) => {
      expect(getDriver(id)).toMatchObject({ ok: false, error: { code: "unknown-driver" } });
    }),
    { numRuns: 100 },
  );
  expect(getDriver("toString")).toMatchObject({ ok: false, error: { code: "unknown-driver" } });
});
