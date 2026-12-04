import { readFileSync } from "node:fs";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchChromium, startApp } from "./harness.js";

// Feature: finish-pages-readme, Properties 1 and 2. The waiting line reads in both looks, and the switch shows its state once.

let app: { url: string; stop(): Promise<void> } | undefined;
let browser: Browser | undefined;

beforeAll(async () => {
  app = await startApp();
  browser = await launchChromium();
}, 120_000);

afterAll(async () => {
  await browser?.close().catch(() => undefined);
  await app?.stop().catch(() => undefined);
});

const WEATHER = JSON.parse(readFileSync(new URL("../fixtures/open-meteo-london-2026-12-01.json", import.meta.url), "utf8"));
const NEWS = readFileSync(new URL("../fixtures/wikipedia-featured-2026-12-01.json", import.meta.url), "utf8");

async function open(): Promise<Page> {
  const context = await browser!.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce", serviceWorkers: "block" });
  await context.route("**/*", async (route) => {
    const host = new URL(route.request().url()).hostname;
    if (host === "127.0.0.1") return route.continue();
    if (host === "api.open-meteo.com") return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(WEATHER) });
    if (host === "api.wikimedia.org") return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: NEWS });
    return route.abort();
  });
  const page = await context.newPage();
  await page.goto(app!.url);
  await page.getByRole("switch", { name: "Daily Haunt" }).waitFor();
  return page;
}

const channels = (css: string): [number, number, number] => {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(css);
  if (m === null) throw new Error(`Not a colour: ${css}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
};
const luminance = ([r, g, b]: [number, number, number]): number => {
  const f = (v: number): number => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a: [number, number, number], b: [number, number, number]): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

describe("the waiting line", () => {
  for (const look of ["everyday", "haunt"] as const) {
    it(`reads at 4.5 to 1 and at 15 px or more in the ${look} look`, async () => {
      const page = await open();
      try {
        const sw = page.getByRole("switch", { name: "Daily Haunt" });
        if (((await sw.getAttribute("aria-checked")) === "true") !== (look === "haunt")) await sw.click();
        await page.waitForSelector(look === "haunt" ? ".desk.haunt" : ".desk:not(.haunt)");
        const line = page.getByTestId("machine-waiting");
        await line.waitFor();
        const facts = await line.evaluate((el) => {
          let node: Element | null = el;
          let ground = "rgba(0, 0, 0, 0)";
          while (node !== null) {
            const bg = getComputedStyle(node).backgroundColor;
            if (!/rgba\(.*,\s*0\)$/.test(bg) && bg !== "transparent") {
              ground = bg;
              break;
            }
            node = node.parentElement;
          }
          const style = getComputedStyle(el);
          return { ink: style.color, ground, size: parseFloat(style.fontSize), text: el.textContent ?? "" };
        });
        expect(contrast(channels(facts.ink), channels(facts.ground))).toBeGreaterThanOrEqual(4.5);
        expect(facts.size).toBeGreaterThanOrEqual(15);
        expect(facts.text).toContain("The press is waiting");
      } finally {
        await page.context().close();
      }
    }, 60_000);
  }
});

describe("the Daily Haunt switch", () => {
  it("has no On or Off word beside it, and keeps its role, name and state", async () => {
    const page = await open();
    try {
      const sw = page.getByRole("switch", { name: /Daily Haunt/ });
      expect(await sw.count()).toBe(1);
      const beside = await page.locator(".haunt-switch:not(.section-switch)").evaluate((label) =>
        [...label.querySelectorAll("*")].filter((el) => el.tagName !== "INPUT").map((el) => (el.textContent ?? "").trim()),
      );
      expect(beside.filter((text) => /^(on|off)$/i.test(text))).toEqual([]);
      const labelText = await page.locator(".haunt-switch:not(.section-switch)").evaluate((label) => (label.textContent ?? "").trim());
      expect(labelText).not.toMatch(/\b(on|off)\s*$/i);
      const before = await sw.getAttribute("aria-checked");
      await sw.click();
      expect(await sw.getAttribute("aria-checked")).not.toBe(before);
      expect(await sw.evaluate((el) => getComputedStyle(el, "::before").content)).toBe("none");
    } finally {
      await page.context().close();
    }
  }, 60_000);
});
