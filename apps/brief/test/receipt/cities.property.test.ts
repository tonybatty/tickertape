// Feature: morning-paper, Property 5: The city list obeys its rules
import { bodyFont } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { CITIES, haversineKm, nearestCity } from "../../src/receipt/cities.js";

function offsetHours(zone: string, ms: number): number {
  const name = new Intl.DateTimeFormat("en-GB", { timeZone: zone, timeZoneName: "longOffset" })
    .formatToParts(ms)
    .find((p) => p.type === "timeZoneName")!.value;
  const m = /GMT([+-])(\d\d):(\d\d)/.exec(name);
  if (!m) return 0;
  return (m[1] === "-" ? -1 : 1) * (Number(m[2]) + Number(m[3]) / 60);
}

describe("Property 5: The city list obeys its rules", () => {
  it("has the size, order, ids, zones and characters the rules ask for", () => {
    expect(CITIES.length).toBeGreaterThanOrEqual(95);
    expect(CITIES.length).toBeLessThanOrEqual(105);
    expect(CITIES[0]).toMatchObject({ id: "london", timeZone: "Europe/London" });
    expect(new Set(CITIES.map((c) => c.id)).size).toBe(CITIES.length);
    for (const c of CITIES) {
      expect(c.id).toMatch(/^[a-z-]+$/);
      expect(() => new Intl.DateTimeFormat("en-GB", { timeZone: c.timeZone })).not.toThrow();
      expect(c.lat).toBeGreaterThanOrEqual(-90);
      expect(c.lat).toBeLessThanOrEqual(90);
      expect(c.lon).toBeGreaterThanOrEqual(-180);
      expect(c.lon).toBeLessThanOrEqual(180);
      for (const ch of Array.from(c.name + c.country)) expect(bodyFont.characters.has(ch), `${c.id}: ${ch}`).toBe(true);
    }
  });

  it("spreads over the continents and the whole-hour zones", () => {
    for (const region of ["Africa", "Asia", "Europe", "North America", "South America", "Oceania"]) {
      expect(CITIES.filter((c) => c.region === region).length, region).toBeGreaterThanOrEqual(4);
    }
    // Whole-hour zones with a large city. UTC-12 (no inhabited land) and UTC-2 (no large city) have none.
    const seen = new Set<number>();
    for (const c of CITIES) for (const ms of [Date.UTC(2026, 0, 15), Date.UTC(2026, 6, 15)]) seen.add(offsetHours(c.timeZone, ms));
    for (let h = -11; h <= 12; h++) if (h !== -2) expect(seen.has(h), `UTC${h}`).toBe(true);
  });

  it("finds the nearest city", () => {
    for (const c of CITIES) expect(nearestCity(c.lat, c.lon).id).toBe(c.id);
    fc.assert(
      fc.property(fc.double({ min: -90, max: 90, noNaN: true }), fc.double({ min: -180, max: 180, noNaN: true }), (lat, lon) => {
        const best = Math.min(...CITIES.map((c) => haversineKm(lat, lon, c.lat, c.lon)));
        expect(haversineKm(lat, lon, nearestCity(lat, lon).lat, nearestCity(lat, lon).lon)).toBe(best);
      }),
      { numRuns: 100 },
    );
  });
});
