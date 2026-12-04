import { siteLink } from "@tickertape/deploy";
import { loadStories } from "@tickertape/story-library";
import type { Browser, BrowserContextOptions, Page } from "playwright";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { buildApp, type BuiltApp } from "../helpers/build.js";
import { blackPixels, launchChromium, newGuardedContext, receiptText, startPreview, storyTitle } from "../helpers/browser.js";
import { makeStory } from "../helpers/stories.js";

// Feature: story-dispenser. One real browser, no network: every host but 127.0.0.1 is blocked, and a blocked request
// fails the test. Each test names the requirements it checks.

const TITLES = loadStories({ release: false }).map((s) => s.title);
const READY = "Your story is ready to read.";
const FIVE = "Choose a 5 minute story";

let browser: Browser;
let main: { app: BuiltApp; url: string; close(): Promise<void> };
let offerApp: { app: BuiltApp; url: string; close(): Promise<void> };
let blocked: string[] = [];

async function serve(app: BuiltApp): Promise<{ app: BuiltApp; url: string; close(): Promise<void> }> {
  return { app, ...(await startPreview(app.outDir)) };
}

beforeAll(async () => {
  browser = await launchChromium();
  main = await serve(await buildApp({ TICKERTAPE_COMMIT: "3f9a2c1" + "0".repeat(33), TICKERTAPE_COMMIT_DATE: "2026-12-03" }));
  // A library with no dark tale on shelf 1, for the Offer.
  const library = [
    makeStory({ id: "o1", shelf: 1, mark: "neither", title: "Plain One" }),
    makeStory({ id: "o2", shelf: 1, mark: "neither", title: "Plain Two" }),
    makeStory({ id: "o3", shelf: 3, mark: "ghost", title: "Ghost Three" }),
    makeStory({ id: "o4", shelf: 3, mark: "dark", title: "Dark Three" }),
    makeStory({ id: "o5", shelf: 5, mark: "dark", title: "Dark Five" }),
  ];
  offerApp = await serve(await buildApp({}, () => library));
}, 180_000);

afterAll(async () => {
  await browser?.close().catch(() => undefined);
  for (const s of [main, offerApp]) {
    await s?.close().catch(() => undefined);
    await s?.app.remove().catch(() => undefined);
  }
});

afterEach(() => {
  const seen = blocked;
  blocked = [];
  expect(seen, "a request went to a host other than 127.0.0.1").toEqual([]);
});

async function open(url: string, options: BrowserContextOptions = {}, before?: (page: Page) => Promise<void>): Promise<Page> {
  const guarded = await newGuardedContext(browser, { viewport: { width: 390, height: 844 }, ...options });
  const page = await guarded.context.newPage();
  // The guard's list is read by the afterEach above.
  blocked = guarded.blocked;
  if (before !== undefined) await before(page);
  await page.goto(url);
  return page;
}

// Choosing a length prints nothing; Print story prints (print-controls spec, Requirement 1.2).
const printing = async (page: Page, label: string) => {
  await page.getByRole("button", { name: label }).click();
  await page.getByRole("button", { name: "Print story" }).click();
};
const done = (page: Page, timeout = 20_000) => page.getByText(READY).waitFor({ timeout });
const status = (page: Page) => page.locator(".tt-status");

describe("the Story dispenser in a real browser", () => {
  it("Print one story (Requirements 17.1, 2.2)", async () => {
    const page = await open(main.url);
    await printing(page, FIVE);
    await done(page);
    expect(await blackPixels(page)).toBeGreaterThan(0);
    expect(storyTitle(await receiptText(page), TITLES)).not.toBeNull();
    await page.context().close();
  }, 60_000);

  it("The Offer (Requirements 4.1 to 4.5)", async () => {
    const page = await open(offerApp.url, { reducedMotion: "reduce" });
    await printing(page, "Choose a 1 minute story");
    await page.getByText("There is no dark tale that short.").waitFor({ timeout: 10_000 });
    const buttons = page.locator('[data-testid="offer"] button');
    expect(await buttons.count()).toBe(2);
    expect(await buttons.nth(0).innerText()).toBe("Print a dark tale from the 3 minute shelf");
    await buttons.nth(1).click();
    await done(page);
    expect(await blackPixels(page)).toBeGreaterThan(0);
    expect(await page.locator('[data-testid="offer"]').count()).toBe(0);
    const text = await receiptText(page);
    expect(text.includes("Plain One") || text.includes("Plain Two")).toBe(true);
    await page.context().close();
  }, 60_000);

  it("Skip the feed (Requirement 9.2)", async () => {
    const page = await open(main.url, {}, (p) => p.clock.install());
    await printing(page, FIVE);
    expect(await status(page).innerText()).not.toBe(READY);
    // A tap on the paper finishes the feed with no time passed: the clock is never run.
    await page.locator('[data-testid="receipt"] .tt-paper').dispatchEvent("click");
    await done(page, 10_000);
    expect(await blackPixels(page)).toBeGreaterThan(0);
    await page.context().close();
  }, 60_000);

  it("Reduced motion (Requirements 9.3, 8.3)", async () => {
    const page = await open(main.url, { reducedMotion: "reduce" });
    await printing(page, FIVE);
    await done(page, 1_000);
    expect(await blackPixels(page)).toBeGreaterThan(0);
    // The printer stays in view and the page does not scroll (downward-feed spec).
    const top = await page.evaluate(() => document.querySelector(".tt-press-body")!.getBoundingClientRect().top);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await page.context().close();
  }, 60_000);

  it("Reading first (Requirements 7.2, 7.3, 7.8, 8.2)", async () => {
    const page = await open(main.url);
    await printing(page, FIVE);
    await done(page);
    // The page does not follow the paper or settle on it: the printer is in view and the scroll has not moved.
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    const dock = await page.evaluate(() => {
      const r = document.querySelector('[data-testid="dock"]')!.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, height: innerHeight };
    });
    expect(dock.top).toBeGreaterThanOrEqual(0);
    expect(dock.bottom).toBeLessThanOrEqual(dock.height + 1);
    const boxes = await page.evaluate(() =>
      ['.machine', '[data-testid="paper-area"]'].map((selector) => {
        const el = document.querySelector(selector)!;
        return { overflowY: getComputedStyle(el).overflowY, scroll: el.scrollHeight, client: el.clientHeight };
      }),
    );
    for (const box of boxes) {
      expect(box.overflowY).toBe("visible");
      expect(box.scroll).toBeLessThanOrEqual(box.client + 1);
    }
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight }));
    const ends = await page.evaluate(() => ({
      receiptBottom: document.querySelector('[data-testid="receipt"]')!.getBoundingClientRect().bottom,
      dockTop: document.querySelector('[data-testid="dock"]')!.getBoundingClientRect().top,
    }));
    expect(ends.receiptBottom).toBeLessThanOrEqual(ends.dockTop + 1);
    await page.context().close();
  }, 60_000);

  it("Laptop (Requirements 10.1 to 10.3, machine-stories 3, 7, 12)", async () => {
    const page = await open(main.url, { viewport: { width: 1440, height: 900 } });
    const facts = await page.evaluate(() => {
      const machine = document.querySelector(".machine")!.getBoundingClientRect();
      const dock = document.querySelector('[data-testid="dock"]')!.getBoundingClientRect();
      const card = document.querySelector(".dock-inner")!;
      const printer = document.querySelector(".tt-press-body")!.getBoundingClientRect();
      return {
        left: machine.left,
        right: innerWidth - machine.right,
        dockWidth: dock.width,
        dockCentre: dock.left + dock.width / 2 - innerWidth / 2,
        dockGap: innerHeight - dock.bottom,
        radius: getComputedStyle(card).borderTopLeftRadius,
        printerWidth: printer.width,
        printerCentre: printer.left + printer.width / 2 - innerWidth / 2,
        look: document.documentElement.getAttribute("data-look"),
      };
    });
    expect(Math.abs(facts.left - facts.right)).toBeLessThanOrEqual(2);
    // From 1280 px wide the key panel stands to the right of the printer and is inside the window (panel-and-status spec, Requirement 1).
    expect(facts.dockWidth).toBeGreaterThanOrEqual(340);
    expect(facts.dockCentre - facts.dockWidth / 2).toBeGreaterThan(207);
    expect(facts.dockCentre + facts.dockWidth / 2).toBeLessThanOrEqual(720);
    expect(facts.dockGap).toBeGreaterThanOrEqual(16);
    expect(facts.radius).toBe("20px");
    expect(Math.abs(facts.printerWidth - 415)).toBeLessThanOrEqual(1);
    expect(Math.abs(facts.printerCentre)).toBeLessThanOrEqual(1);
    // Dark tales opens on, so the page opens in the dark look. Turning it off gives the light look at once.
    expect(facts.look).toBe("dark");
    await page.getByRole("switch", { name: "Dark tales" }).click();
    expect(await page.evaluate(() => document.documentElement.getAttribute("data-look"))).toBe("light");
    const [r, g, b] = ((await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).match(/\d+/g) ?? []).map(Number);
    expect(Math.min(r!, g!, b!)).toBeGreaterThan(150);
    await page.context().close();
  }, 60_000);

  it("No repeats (Requirements 5.3, 5.4)", async () => {
    const page = await open(main.url, { reducedMotion: "reduce" });
    await page.getByRole("switch").click();
    const titles: string[] = [];
    for (let i = 0; i < 2; i++) {
      const before = await receiptText(page);
      await printing(page, "Choose a 3 minute story");
      await expect.poll(() => receiptText(page), { timeout: 10_000 }).not.toBe(before);
      await done(page);
      titles.push(storyTitle(await receiptText(page), TITLES) ?? "?");
    }
    // The 3 minute shelf of the local build holds many stories, so two prints in a row differ.
    expect(titles[0]).not.toBe("?");
    expect(titles[1]).not.toBe(titles[0]);
    await page.context().close();
  }, 60_000);

  it("Reload (Requirements 3.5, 5.8)", async () => {
    const page = await open(main.url, { reducedMotion: "reduce" });
    await page.getByRole("switch").click();
    await printing(page, "Choose a 3 minute story");
    await done(page);
    const first = storyTitle(await receiptText(page), TITLES);
    expect(first).not.toBeNull();
    await page.reload();
    expect(await page.getByRole("switch").getAttribute("aria-checked")).toBe("false");
    await printing(page, "Choose a 3 minute story");
    await done(page);
    expect(storyTitle(await receiptText(page), TITLES)).not.toBe(first);
    await page.context().close();
  }, 60_000);

  it("Offline (Requirement 14.5)", async () => {
    const page = await open(main.url, { reducedMotion: "reduce", serviceWorkers: "allow" });
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.context().setOffline(true);
    await page.reload();
    await printing(page, FIVE);
    await done(page);
    expect(await blackPixels(page)).toBeGreaterThan(0);
    await page.context().close();
  }, 60_000);

  it("Version and way home (Requirements 13.1, 13.3)", async () => {
    const page = await open(main.url);
    expect(await page.locator("[data-build-version]").innerText()).toBe("Build 3f9a2c1, 3 December 2026");
    // The header's Tickertape name links home, and the old "Back to Tickertape" link is gone (machine-stories 1).
    expect(await page.locator(".tt-brand").getAttribute("href")).toBe(siteLink());
    expect(await page.getByRole("link", { name: "Back to Tickertape" }).count()).toBe(0);
    expect(await page.locator(".tt-footer [data-build-version]").count()).toBe(1);
    await page.context().close();
  }, 60_000);

  it("Keys (Requirement 11.3)", async () => {
    const page = await open(main.url, { reducedMotion: "reduce" });
    await page.getByRole("switch").click();
    await printing(page, FIVE);
    await done(page);
    await page.getByRole("button", { name: "Change" }).click();
    await page.getByLabel("Paper size").selectOption("80");
    const keys = await page.evaluate(() => Object.keys(localStorage).sort());
    expect(keys).toEqual(expect.arrayContaining(["stories.settings", "stories.seen", "tickertape:printer:1"]));
    // The printer setting is the one key shared with the other pages (morning fix 1e).
    for (const key of keys) expect(key.startsWith("stories") || key === "tickertape:printer:1", key).toBe(true);
    await page.context().close();
  }, 60_000);
});
