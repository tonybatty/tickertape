// Feature: morning-paper, Property 14: News is read strictly and credited
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { newsLines, newsUrl, parseNews } from "../../src/receipt/news.js";

const fixture = JSON.parse(readFileSync(new URL("../fixtures/wikipedia-featured-2026-12-01.json", import.meta.url), "utf8"));

describe("Property 14: News is read strictly and credited", () => {
  it("reads three headlines and one line with its year from the fixture", () => {
    const parsed = parseNews(fixture);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.day.headlines).toHaveLength(3);
    expect(parsed.day.headlines[0]).toBe("British actor Sir Michael Caine dies at the age of 93.");
    expect(parsed.day.headlines[1]).toContain("People's Party, led by");
    expect(parsed.day.onThisDay?.year).toBe(2019);
  });

  it("refuses answers with no headline, and leaves out a missing On this day", () => {
    for (const bad of [{}, { news: [] }, { news: [{ story: "<b> </b>" }] }, null, "text"]) expect(parseNews(bad).ok).toBe(false);
    const noOtd = parseNews({ news: fixture.news });
    expect(noOtd.ok && noOtd.day.onThisDay).toBeNull();
  });

  it("ends the address with the date and always credits", () => {
    expect(newsUrl("2026-12-01").endsWith("/2026/12/01")).toBe(true);
    const short = newsLines({ headlines: ["Short."], onThisDay: null }, 32, null);
    expect(short.join("\n")).toContain("CC BY-SA 4.0");
    expect(short.join("\n")).toContain("Headlines are shortened");
  });
});
