import { describe, expect, it } from "vitest";
import { extractLines, makeText } from "../src/text.js";

// A small file in the shape of Poe's: every line indented six spaces, an epigraph with an attribution.
const poeLike = [
  "Header text",
  "THE RAVEN",
  "",
  "      Yea, though I walk through the valley of the",
  "      Shadow--",
  "      Salvini.",
  "",
  "                                        --Carlyle",
  "",
  "      Ye who read are still among the living; but I who write shall have",
  "      long since gone my way into the region of shadows\u2014",
  "      for indeed strange things will happen.",
  "",
  "THE RAVEN",
  "END",
].join("\r\n");

describe("extractLines and makeText on a Poe-like file", () => {
  it("joins the paragraphs as worked out by hand", () => {
    const result = extractLines(poeLike, { line: "THE RAVEN", occurrence: 1 }, { line: "END", occurrence: 1 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(makeText(result.lines)).toBe(
      [
        "Yea, though I walk through the valley of the Shadow--Salvini.",
        "--Carlyle",
        "Ye who read are still among the living; but I who write shall have long since gone my way into the region of shadows\u2014for indeed strange things will happen.",
        "THE RAVEN",
      ].join("\n\n"),
    );
  });

  it("finds a repeated line by occurrence", () => {
    const second = extractLines(poeLike, { line: "THE RAVEN", occurrence: 2 }, { line: "END", occurrence: 1 });
    expect(second).toEqual({ ok: true, lines: [] });
    const reversed = extractLines(poeLike, { line: "THE RAVEN", occurrence: 2 }, { line: "Header text", occurrence: 1 });
    expect(reversed.ok).toBe(false);
  });
});

describe("makeText", () => {
  it("joins with no space after a line that ends in a dash", () => {
    expect(makeText(["it\u2014", "and"])).toBe("it\u2014and");
    expect(makeText(["it--", "and"])).toBe("it--and");
  });

  it("joins with no space before a line that starts with a double hyphen", () => {
    expect(makeText(["it", "--and"])).toBe("it--and");
  });

  it("drops a two-line illustration block", () => {
    const lines = ["Once upon a time.", "", "[Illustration: Hansel and", "Gretel in the wood]", "", "The end."];
    expect(makeText(lines)).toBe("Once upon a time.\n\nThe end.");
  });

  it("does not match a marker with trailing spaces", () => {
    const result = extractLines("THE RAVEN  \nx\nEND", { line: "THE RAVEN", occurrence: 1 }, { line: "END", occurrence: 1 });
    expect(result.ok).toBe(false);
  });
});
