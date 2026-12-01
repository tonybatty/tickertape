// Feature: morning-paper, Property 12: Data is never invented
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { CITIES } from "../../src/receipt/cities.js";
import { loadNews, loadWeather } from "../../src/receipt/data.js";
import { keyFor } from "../../src/receipt/store.js";
import { fakeFetcher, type Outcome } from "../fakes/fake-fetcher.js";
import { fakeStorage } from "../fakes/fake-storage.js";

const DATE = "2026-12-01";
const NOW = Date.UTC(2026, 11, 1, 9, 0);
const london = CITIES[0]!;
const paris = CITIES.find((c) => c.id === "paris")!;
const day = { code: 3, highC: 9, lowC: 2, rainPercent: 20, windKmh: 14 };
const goodJson = {
  daily: { time: [DATE], weather_code: [61], temperature_2m_max: [8], temperature_2m_min: [3], precipitation_probability_max: [70], wind_speed_10m_max: [30] },
};

const outcomeArb: fc.Arbitrary<Outcome> = fc.constantFrom<Outcome>(
  { kind: "good", json: goodJson },
  { kind: "good", json: { daily: { time: ["2026-11-30"] } } },
  { kind: "bad-status" },
  { kind: "throw" },
  { kind: "bad-json" },
  { kind: "hang" },
);
const savedArb = fc.constantFrom(
  null,
  "{bad json",
  JSON.stringify({ date: "2026-11-30", placeId: "london", lat: london.lat, lon: london.lon, fetchedAtMs: NOW - 1000, day }),
  JSON.stringify({ date: DATE, placeId: "paris", lat: paris.lat, lon: paris.lon, fetchedAtMs: NOW - 1000, day }),
  JSON.stringify({ date: DATE, placeId: "london", lat: london.lat, lon: london.lon, fetchedAtMs: NOW + 60000, day }),
  JSON.stringify({ date: DATE, placeId: "london", lat: london.lat, lon: london.lon, fetchedAtMs: NOW - 11400000, day }),
);

describe("Property 12: Data is never invented", () => {
  it("returns null or data from a good answer for the same date and place", async () => {
    await fc.assert(
      fc.asyncProperty(outcomeArb, savedArb, async (outcome, saved) => {
        const storage = fakeStorage(saved === null ? {} : { [keyFor("weather")]: saved });
        const result = await loadWeather(london, DATE, { fetcher: fakeFetcher([outcome]), nowMs: NOW, storage, timeoutMs: 5 });
        if (outcome.kind === "good" && outcome.json === goodJson) {
          expect(result).toEqual({ data: { code: 61, highC: 8, lowC: 3, rainPercent: 70, windKmh: 30 }, fetchedAtMs: NOW });
          expect(JSON.parse(storage.map.get(keyFor("weather"))!).placeId).toBe("london");
          return;
        }
        const usable = saved !== null && saved.includes('"fetchedAtMs":' + (NOW - 11400000));
        if (usable) {
          expect(result).toEqual({ data: day, fetchedAtMs: NOW - 11400000 });
          expect(NOW - result!.fetchedAtMs).toBe(11400000);
        } else expect(result).toBeNull();
      }),
      { numRuns: 100 },
    );
  });
});

describe("Property 12: Data is never invented (news)", () => {
  const goodNews = { news: [{ story: "<b>Big</b> thing happens." }], onthisday: [{ text: "Something old.", year: 1900 }] };
  const savedDay = { headlines: ["Saved headline."], onThisDay: null };
  const newsOutcome: fc.Arbitrary<Outcome> = fc.constantFrom<Outcome>(
    { kind: "good", json: goodNews },
    { kind: "good", json: { news: [] } },
    { kind: "bad-status" },
    { kind: "throw" },
    { kind: "bad-json" },
    { kind: "hang" },
  );
  const savedNews = fc.constantFrom(
    null,
    "{bad",
    JSON.stringify({ date: "2026-11-30", fetchedAtMs: NOW - 1000, day: savedDay }),
    JSON.stringify({ date: DATE, fetchedAtMs: NOW + 1, day: savedDay }),
    JSON.stringify({ date: DATE, fetchedAtMs: NOW - 1000, day: { headlines: ["<b>tag</b>"], onThisDay: null } }),
    JSON.stringify({ date: DATE, fetchedAtMs: NOW - 2520000, day: savedDay }),
  );

  it("returns null or news from a good answer for the same date", async () => {
    await fc.assert(
      fc.asyncProperty(newsOutcome, savedNews, async (outcome, saved) => {
        const storage = fakeStorage(saved === null ? {} : { [keyFor("news")]: saved });
        const result = await loadNews(DATE, { fetcher: fakeFetcher([outcome]), nowMs: NOW, storage, timeoutMs: 5 });
        if (outcome.kind === "good" && outcome.json === goodNews) {
          expect(result).toEqual({ data: { headlines: ["Big thing happens."], onThisDay: { year: 1900, text: "Something old." } }, fetchedAtMs: NOW });
          return;
        }
        if (saved !== null && saved.includes(`"fetchedAtMs":${NOW - 2520000}`)) expect(result).toEqual({ data: savedDay, fetchedAtMs: NOW - 2520000 });
        else expect(result).toBeNull();
      }),
      { numRuns: 100 },
    );
  });
});
