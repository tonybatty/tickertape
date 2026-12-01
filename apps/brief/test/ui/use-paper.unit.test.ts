import { describe, expect, it } from "vitest";
import { keyFor } from "../../src/receipt/store.js";
import { TEXT } from "../../src/ui/text.js";
import { fakePage } from "../fakes/fake-page.js";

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
