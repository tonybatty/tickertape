import { describe, expect, it } from "vitest";
import { cityById } from "../../src/receipt/cities.js";
import { formatDuration, skyLines } from "../../src/receipt/sun.js";

describe("sun words", () => {
  it("formats durations", () => {
    expect(formatDuration(468)).toBe("7 h 48 min");
    expect(formatDuration(60)).toBe("1 h 0 min");
  });

  it("gives the sky lines for London at midwinter in order", () => {
    const lines = skyLines({ date: "2026-12-21", place: cityById("london")!, haunt: false });
    expect(lines.map((l) => l.split(" ")[0])).toEqual(["Sunrise", "Sunset", "Daylight", "Worked"]);
  });
});
