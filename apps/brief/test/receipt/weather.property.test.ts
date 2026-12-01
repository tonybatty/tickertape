// Feature: morning-paper, Property 11: Weather is read strictly and printed in words
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { CITIES } from "../../src/receipt/cities.js";
import { WMO_CODES, parseWeather, weatherLines, weatherUrl } from "../../src/receipt/weather.js";

const answer = (date: string, v: { code: number; hi: number; lo: number; rain: number; wind: number }) => ({
  daily: {
    time: [date],
    weather_code: [v.code],
    temperature_2m_max: [v.hi],
    temperature_2m_min: [v.lo],
    precipitation_probability_max: [v.rain],
    wind_speed_10m_max: [v.wind],
  },
});

const valuesArb = fc.record({
  code: fc.oneof(fc.constantFrom(...WMO_CODES), fc.integer({ min: 0, max: 2000 })),
  hi: fc.double({ min: -60, max: 60, noNaN: true }),
  lo: fc.double({ min: -60, max: 60, noNaN: true }),
  rain: fc.integer({ min: 0, max: 100 }),
  wind: fc.double({ min: 0, max: 300, noNaN: true }),
});

describe("Property 11: Weather is read strictly and printed in words", () => {
  it("reads valid answers and prints them in words", () => {
    fc.assert(
      fc.property(valuesArb, (v) => {
        const parsed = parseWeather(answer("2026-12-01", v), "2026-12-01");
        expect(parsed.ok).toBe(true);
        if (!parsed.ok) return;
        const text = weatherLines(parsed.day, null).join("\n");
        for (const bad of ["null", "undefined", "NaN", "-0 ", "-0,"]) expect(text.includes(bad), bad).toBe(false);
        expect(text.toLowerCase()).toContain("forecast");
        expect(text).toContain("percent");
        expect(text).toContain("km/h");
        expect(text).toContain("Weather data by Open-Meteo.com, CC BY 4.0.");
      }),
      { numRuns: 100 },
    );
  });

  it("refuses invalid answers", () => {
    fc.assert(
      fc.property(valuesArb, fc.integer({ min: 0, max: 5 }), (v, which) => {
        const good = answer("2026-12-01", v);
        const bad: unknown[] = [
          answer("2026-12-02", v),
          { daily: { ...good.daily, temperature_2m_max: undefined } },
          { daily: { ...good.daily, wind_speed_10m_max: ["21"] } },
          answer("2026-12-01", { ...v, rain: 101 + v.rain }),
          null,
          "not json",
        ];
        expect(parseWeather(bad[which], "2026-12-01").ok).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it("builds the address from the place and date, with no key", () => {
    fc.assert(
      fc.property(fc.constantFrom(...CITIES), (city) => {
        const url = new URL(weatherUrl(city, "2026-12-01"));
        expect(url.origin + url.pathname).toBe("https://api.open-meteo.com/v1/forecast");
        expect(url.searchParams.get("timezone")).toBe(city.timeZone);
        expect(url.searchParams.get("start_date")).toBe("2026-12-01");
        expect(url.searchParams.get("end_date")).toBe("2026-12-01");
        expect(url.searchParams.get("latitude")).toMatch(/^-?\d+\.\d\d$/);
        expect(url.searchParams.get("longitude")).toMatch(/^-?\d+\.\d\d$/);
        expect([...url.searchParams.keys()].some((k) => /key/i.test(k))).toBe(false);
      }),
      { numRuns: 100 },
    );
  });
});
