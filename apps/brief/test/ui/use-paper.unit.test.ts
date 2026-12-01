import { describe, expect, it } from "vitest";
import { keyFor } from "../../src/receipt/store.js";
import { TEXT } from "../../src/ui/text.js";
import { fakePage } from "../fakes/fake-page.js";
import { fakeFetcher } from "../fakes/fake-fetcher.js";
import { CITIES } from "../../src/receipt/cities.js";
import { readFileSync } from "node:fs";

const londonFixture = JSON.parse(readFileSync(new URL("../fixtures/open-meteo-london-2026-12-01.json", import.meta.url), "utf8"));

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("usePaper", () => {
  it("saves a changed to-do and rebuilds after the wait", async () => {
    const { paper, storage, timers } = fakePage();
    await flush();
    const before = paper.previewCount.value;
    paper.setTodo(0, "Water the plants");
    expect(JSON.parse(storage.map.get(keyFor("todos"))!)).toEqual(["Water the plants", "Buy milk"]);
    expect(paper.previewCount.value).toBe(before);
    timers.runAll();
    await flush();
    expect(paper.previewCount.value).toBe(before + 1);
    expect(paper.paper.value?.ok && paper.paper.value.page.plainText.includes("Water the plants")).toBe(true);
  });

  it("rebuilds once for many keystrokes", async () => {
    const { paper, timers } = fakePage();
    await flush();
    const before = paper.previewCount.value;
    for (let i = 1; i <= 13; i++) paper.setTodo(0, "Call".padEnd(4 + i, "x"));
    expect(timers.count()).toBe(1);
    timers.runAll();
    await flush();
    expect(paper.previewCount.value).toBe(before + 1);
  });

  it("refuses a ninth to-do with the message", () => {
    const { paper } = fakePage();
    for (let i = 0; i < 6; i++) paper.addTodo();
    expect(paper.todos.value.length).toBe(8);
    paper.addTodo();
    expect(paper.todos.value.length).toBe(8);
    expect(paper.message.value?.text).toBe(TEXT.tooManyTodos);
  });

  it("uses the device position and saves it", async () => {
    const { paper, storage } = fakePage({
      geolocation: { getCurrentPosition: (ok) => ok({ coords: { latitude: 48.857, longitude: 2.349 } }) },
    });
    await paper.useLocation();
    expect(paper.place.value).toMatchObject({ id: "device", name: "Near Paris", lat: 48.86, lon: 2.35, timeZone: "Europe/London" });
    expect(JSON.parse(storage.map.get(keyFor("place"))!).name).toBe("Near Paris");
  });

  it("keeps the place and gives numbered steps when the position is refused", async () => {
    const { paper } = fakePage({ geolocation: { getCurrentPosition: (_ok, fail) => fail({ code: 1, message: "User denied Geolocation" }) } });
    await paper.useLocation();
    expect(paper.place.value.id).toBe("london");
    expect(paper.message.value?.steps.length).toBeGreaterThan(0);
    expect(paper.message.value?.text).not.toContain("denied");
  });

  it("never reaches for USB in the preview", async () => {
    const { paper, usbCalls, timers } = fakePage();
    await flush();
    paper.setNote("Hello");
    timers.runAll();
    await flush();
    expect(usbCalls()).toBe(0);
  });
});

describe("usePaper fetching", () => {
  const weatherHosts = (urls: string[]) => urls.filter((u) => u.startsWith("https://api.open-meteo.com/")).length;

  it("fetches once on open, once on a place change, once on Print, and at no other time", async () => {
    const { paper, fetcher, timers } = fakePage({ fetcher: fakeFetcher(() => ({ kind: "good", json: londonFixture })) });
    await paper.opened;
    expect(weatherHosts(fetcher.urls)).toBe(1);
    paper.setTodo(0, "Call the bank");
    paper.setNote("A note");
    paper.setBudget(45);
    timers.runAll();
    await flush();
    expect(weatherHosts(fetcher.urls)).toBe(1);
    paper.setPlace(CITIES.find((c) => c.id === "paris")!);
    await flush();
    await flush();
    expect(weatherHosts(fetcher.urls)).toBe(2);
    await paper.print();
    expect(weatherHosts(fetcher.urls)).toBe(3);
  });

  it("fetches the news at the same times as the weather", async () => {
    const { paper, fetcher, timers } = fakePage({ fetcher: fakeFetcher(() => ({ kind: "throw" })) });
    const newsCount = () => fetcher.urls.filter((u) => u.startsWith("https://api.wikimedia.org/")).length;
    await paper.opened;
    expect(newsCount()).toBe(1);
    paper.setNote("x");
    timers.runAll();
    await flush();
    expect(newsCount()).toBe(1);
    await paper.print();
    expect(newsCount()).toBe(2);
  });

  it("still prints when the fetch fails", async () => {
    const { paper } = fakePage({ fetcher: fakeFetcher([{ kind: "throw" }]) });
    await paper.opened;
    const state = await paper.print();
    expect(state.kind).toBe("done");
    expect(paper.paper.value?.ok && paper.paper.value.page.plainText.includes("Weather in")).toBe(false);
  });

  it("puts the weather on the paper when the fetch works", async () => {
    const { paper } = fakePage({ fetcher: fakeFetcher(() => ({ kind: "good", json: londonFixture })) });
    await paper.opened;
    await paper.print();
    expect(paper.paper.value?.ok && paper.paper.value.page.plainText.includes("Weather in London")).toBe(true);
  });
});
