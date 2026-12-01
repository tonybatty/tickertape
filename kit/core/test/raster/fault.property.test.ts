import fc from "fast-check";
import { expect, test } from "vitest";
import type { Driver, EncodeResult, Job } from "../../src/raster/driver.js";
import { escposDriver } from "../../src/raster/escpos.js";
import { roundTrip } from "../../src/raster/round-trip.js";
import { escposJobArbitrary, normalizeDevice } from "./escpos.helpers.js";
import { parseEscpos } from "./escpos-parse.js";

// Faults live only in this file. They wrap the real Driver and change the bytes it returns, so
// the production code has no switch or hook for them (Requirement 16.3).

type Fault = { name: string; change: (bytes: Uint8Array, drawerOff: readonly number[]) => Uint8Array | undefined };

const bandsOf = (bytes: Uint8Array, drawerOff: readonly number[]) =>
  parseEscpos(bytes, drawerOff).flatMap((c) => (c.type === "band" ? [c] : []));

const faults: Fault[] = [
  {
    name: "flip one payload bit",
    change: (bytes, d) => {
      const band = bandsOf(bytes, d)[0]!;
      const out = Uint8Array.from(bytes);
      out[band.offset + 8 + Math.floor(band.dataLength / 2)]! ^= 0x10;
      return out;
    },
  },
  {
    name: "change a Band's row count",
    change: (bytes, d) => {
      const band = bandsOf(bytes, d)[0]!;
      const out = Uint8Array.from(bytes);
      out[band.offset + 6] = (out[band.offset + 6]! + 1) & 0xff;
      return out;
    },
  },
  {
    name: "change a Band's width bytes",
    change: (bytes, d) => {
      const band = bandsOf(bytes, d)[0]!;
      const out = Uint8Array.from(bytes);
      out[band.offset + 4] = (out[band.offset + 4]! + 1) & 0xff;
      return out;
    },
  },
  {
    name: "drop a Band",
    change: (bytes, d) => {
      const bands = bandsOf(bytes, d);
      const band = bands[bands.length - 1]!;
      const end = band.offset + 8 + band.dataLength;
      return Uint8Array.from([...bytes.slice(0, band.offset), ...bytes.slice(end)]);
    },
  },
  {
    name: "swap two Bands",
    change: (bytes, d) => {
      // Two neighbouring Bands with different content, or no fault possible for this input.
      const bands = bandsOf(bytes, d);
      for (let i = 0; i + 1 < bands.length; i++) {
        const a = bands[i]!;
        const b = bands[i + 1]!;
        const aBytes = bytes.slice(a.offset, a.offset + 8 + a.dataLength);
        const bBytes = bytes.slice(b.offset, b.offset + 8 + b.dataLength);
        if (aBytes.length !== bBytes.length || aBytes.every((v, k) => v === bBytes[k])) continue;
        return Uint8Array.from([...bytes.slice(0, a.offset), ...bBytes, ...aBytes, ...bytes.slice(b.offset + 8 + b.dataLength)]);
      }
      return undefined;
    },
  },
  {
    name: "write the bits least significant first",
    change: (bytes, d) => {
      const out = Uint8Array.from(bytes);
      let changed = false;
      for (const band of bandsOf(bytes, d)) {
        for (let i = band.offset + 8; i < band.offset + 8 + band.dataLength; i++) {
          const v = out[i]!;
          let reversed = 0;
          for (let bit = 0; bit < 8; bit++) reversed |= ((v >> bit) & 1) << (7 - bit);
          if (reversed !== v) changed = true;
          out[i] = reversed;
        }
      }
      return changed ? out : undefined;
    },
  },
];

function faulty(fault: Fault, drawerOff: readonly number[]): Driver {
  return {
    id: escposDriver.id,
    decode: escposDriver.decode,
    encode: (job: Job, profile): EncodeResult => {
      const real = escposDriver.encode(job, profile);
      if (!real.ok) return real;
      const changed = fault.change(real.outputs[0]!, drawerOff);
      return { ok: true, outputs: [changed ?? real.outputs[0]!] };
    },
  };
}

// Feature: raster-encoding, Property 18: A broken encoder fails the round trip
for (const fault of faults) {
  test(`Property 18: roundTrip fails when the encoder will ${fault.name}`, () => {
    let exercised = 0;
    fc.assert(
      fc.property(escposJobArbitrary(3, 80), ({ device, job }) => {
        const profile = normalizeDevice({ ...device, cutter: "full" });
        const real = escposDriver.encode(job, profile);
        if (!real.ok) throw new Error("encode failed");
        // A fault that cannot be built for this input (two identical bands, say) is skipped.
        fc.pre(fault.change(real.outputs[0]!, profile.escpos.drawerOff) !== undefined);
        exercised++;
        expect(roundTrip(faulty(fault, profile.escpos.drawerOff), job, profile).ok).toBe(false);
      }),
      { numRuns: 100 },
    );
    expect(exercised).toBeGreaterThanOrEqual(30);
  });
}

test("Property 18: roundTrip passes for the real Driver, with and without a cutter", () => {
  fc.assert(
    fc.property(escposJobArbitrary(4, 200), ({ device, job }) => {
      expect(roundTrip(escposDriver, job, normalizeDevice(device))).toEqual({ ok: true });
    }),
    { numRuns: 100 },
  );
});
