import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WMO_CODES, parseWeather, weatherLines, weatherWords } from "../../src/receipt/weather.js";

const fixture = JSON.parse(readFileSync(new URL("../fixtures/open-meteo-london-2026-12-01.json", import.meta.url), "utf8"));

describe("weather", () => {
  it("prints the fixture in words", () => {
    const parsed = parseWeather(fixture, "2026-12-01");
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const text = weatherLines(parsed.day, null).join("\n");
    expect(text).toContain("Drizzle");
    expect(text).toContain("High 13 C, low 11 C");
    expect(text).toContain("Chance of rain 100 percent");
    expect(text).toContain("Wind up to 21 km/h");
    expect(text.toLowerCase()).toContain("forecast");
    expect(text).toContain("Weather data by Open-Meteo.com, CC BY 4.0.");
  });

  it("has words for every code in the table", () => {
    for (const code of WMO_CODES) expect(weatherWords(code)).not.toBe("Conditions not available");
    expect(weatherWords(1234)).toBe("Conditions not available");
  });
});
