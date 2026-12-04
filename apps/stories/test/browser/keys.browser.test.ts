import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp, type BuiltApp } from "../helpers/build.js";
import { launchChromium, newGuardedContext, startPreview } from "../helpers/browser.js";

// Feature: machine-stories. The 1, 3 and 5 minute keys are primary keys in a plain key panel.

let browser: Browser;
let app: BuiltApp;
let server: { url: string; close(): Promise<void> };

beforeAll(async () => {
  browser = await launchChromium();
  app = await buildApp({});
  server = await startPreview(app.outDir);
}, 180_000);

afterAll(async () => {
  await browser?.close().catch(() => undefined);
  await server?.close().catch(() => undefined);
  await app?.remove().catch(() => undefined);
});

const LABELS = ["Choose a 1 minute story", "Choose a 3 minute story", "Choose a 5 minute story"];

// machine-stories requirements 7 to 9: one plain key panel with a heading, the Dark tales row and three primary keys.
describe("the key panel", () => {
  it("has the heading, the Dark tales row with its state word, and three primary keys (phone)", async () => {
    const { context } = await newGuardedContext(browser, { viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto(server.url);
    const first = page.getByRole("button", { name: LABELS[0]! });
    await first.waitFor();
    expect(await page.locator(".dock-title").innerText()).toBe("How long do you have?");
    // The switch keeps its name; the visible word is not part of it.
    const sw = page.getByRole("switch", { name: "Dark tales", exact: true });
    expect(await sw.innerText()).toMatch(/Dark tales\s+On/);
    expect(await sw.getAttribute("aria-label")).toBe("Dark tales");
    expect(await page.locator(".dark-hint").innerText()).toBe("On: dark tales first.");
    expect(await page.locator(".dark-hint").evaluate((el) => el.getBoundingClientRect().width)).toBeLessThanOrEqual(1);
    const keys: { height: number; width: number; number: string; unit: string; unitSize: string; numberSize: string; bg: string; edge: string; radius: string; stacked: boolean }[] = [];
    for (const label of LABELS) {
      keys.push(
        await page.getByRole("button", { name: label }).evaluate((el) => {
          const s = getComputedStyle(el);
          const n = el.querySelector(".shelf-number")!;
          const u = el.querySelector(".shelf-unit")!;
          return {
            height: el.getBoundingClientRect().height,
            width: el.getBoundingClientRect().width,
            number: n.textContent!,
            unit: u.textContent!,
            unitSize: getComputedStyle(u).fontSize,
            numberSize: getComputedStyle(n).fontSize,
            bg: s.backgroundColor,
            edge: s.boxShadow,
            radius: s.borderTopLeftRadius,
            stacked: u.getBoundingClientRect().top >= n.getBoundingClientRect().bottom - 1,
          };
        }),
      );
    }
    expect(keys.map((k) => [k.number, k.unit])).toEqual([["1", "minute"], ["3", "minutes"], ["5", "minutes"]]);
    for (const k of keys) {
      expect(k.height).toBe(56);
      expect(Math.abs(k.width - keys[0]!.width)).toBeLessThanOrEqual(1);
      expect(k.numberSize).toBe("28px");
      expect(k.unitSize).toBe("13px");
      expect(k.radius).toBe("14px");
      expect(k.stacked).toBe(true);
      // Dark tales is on, so the keys are the orange of the dark look.
      expect(k.bg).toBe("rgb(240, 160, 112)");
      expect(k.edge).toContain("0px 4px 0px 0px");
    }
    // Pressed down: the key sits lower and its edge is thinner. Letting go off the key presses nothing.
    const box = (await first.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(200);
    const pressed = await first.evaluate((el) => ({ transform: getComputedStyle(el).transform, shadow: getComputedStyle(el).boxShadow }));
    await page.mouse.move(2, 2);
    await page.mouse.up();
    expect(pressed.transform).not.toBe("none");
    expect(pressed.shadow).toContain("0px 1px 0px 0px");
    // Focus by keyboard shows a ring.
    await page.getByRole("switch").focus();
    await page.keyboard.press("Tab");
    const ring = await page.evaluate(() => {
      const s = getComputedStyle(document.activeElement!);
      return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
    });
    expect(ring.style).not.toBe("none");
    expect(ring.width).toBeGreaterThanOrEqual(2);
    await context.close();
  }, 60_000);

  it("laptop: keys are 64 px, side by side, 12 px apart, with the number 28 px and the word 16 px; the look follows the switch", async () => {
    const { context } = await newGuardedContext(browser, { viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();
    await page.goto(server.url);
    await page.getByRole("button", { name: LABELS[0]! }).waitFor();
    const facts = await page.evaluate(() => {
      const keys = Array.from(document.querySelectorAll<HTMLElement>(".shelf-button")).map((k) => k.getBoundingClientRect());
      const k = document.querySelector(".shelf-button")!;
      const n = k.querySelector(".shelf-number")!.getBoundingClientRect();
      const u = k.querySelector(".shelf-unit")!;
      return {
        heights: keys.map((r) => r.height),
        gaps: [keys[1]!.left - keys[0]!.right, keys[2]!.left - keys[1]!.right],
        widths: keys.map((r) => r.width),
        sideBySide: u.getBoundingClientRect().left >= n.right - 1,
        unitSize: getComputedStyle(u).fontSize,
        opacity: getComputedStyle(u).opacity,
      };
    });
    expect(facts.heights).toEqual([64, 64, 64]);
    for (const g of facts.gaps) expect(Math.abs(g - 12)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(facts.widths[0]! - facts.widths[2]!)).toBeLessThanOrEqual(1);
    expect(facts.sideBySide).toBe(true);
    expect(facts.unitSize).toBe("16px");
    expect(facts.opacity).toBe("0.85");
    await page.getByRole("switch", { name: "Dark tales" }).click();
    expect(await page.getByRole("button", { name: LABELS[0]! }).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(43, 39, 35)");
    expect(await page.locator(".tt-switch__state").innerText()).toBe("Off");
    await context.close();
  }, 60_000);
});
