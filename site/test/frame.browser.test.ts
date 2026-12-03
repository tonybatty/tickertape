import { readFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { AddressInfo } from "node:net";
import { chromium, type Browser, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { frameFixtureHtml } from "../../kit/web/test/frame-fixture";
import { launchOrExplain } from "./helpers/launch";

// Feature: machine-frame, properties 7, 9, 10, 11 and 12 in Chromium. The fixture is the shared frame in both looks.
// Set TT_PICTURES to a folder to write the pictures of the fixture there.
const webSrc = fileURLToPath(new URL("../../kit/web/src/", import.meta.url));
const SIZES = [
  { name: "1920", width: 1920, height: 1080 },
  { name: "390", width: 390, height: 844 },
] as const;
const LOOKS = ["light", "dark"] as const;
const BRASS = "rgb(184, 146, 79)";

let browser: Browser;
let server: Server;
let origin: string;

beforeAll(async () => {
  browser = await launchOrExplain(() => chromium.launch({ headless: true }));
  server = createServer((req, res) => {
    void (async () => {
      const url = new URL(req.url ?? "/", "http://localhost");
      try {
        if (url.pathname === "/") {
          const html = await frameFixtureHtml(url.searchParams.get("look") === "dark" ? "dark" : "light");
          res.writeHead(200, { "content-type": "text/html" }).end(html);
          return;
        }
        const file = join(webSrc, url.pathname);
        if (!file.startsWith(webSrc)) throw new Error("outside");
        const type = file.endsWith(".css") ? "text/css" : "font/ttf";
        res.writeHead(200, { "content-type": type }).end(await readFile(file));
      } catch {
        res.writeHead(404).end();
      }
    })();
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
});

async function open(width: number, height: number, look: string, reducedMotion: "reduce" | "no-preference" = "no-preference"): Promise<{ page: Page; close: () => Promise<void> }> {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion, serviceWorkers: "block" });
  const page = await context.newPage();
  await page.goto(`${origin}/?look=${look}`);
  await page.evaluate(() => document.fonts.ready);
  return { page, close: () => context.close() };
}

describe("Property 7: the c and the k of Tickertape stay apart", () => {
  for (const size of SIZES) {
    test(`at ${size.name} wide, at 20, 24, 48 and 72 px, Grenze Gotisch leaves a blank column between c and k`, { timeout: 60_000 }, async () => {
      const { page, close } = await open(size.width, size.height, "light");
      try {
        const result = await page.evaluate(async () => {
          const SCALE = 4;
          /** Blank dot columns between the ink of the c and the ink of the k, in dots at 4x. */
          const gapFor = async (family: string, weight: number, px: number): Promise<number> => {
            const font = `${weight} ${px * SCALE}px "${family}"`;
            await document.fonts.load(font, "Tickertape");
            const canvas = document.createElement("canvas");
            canvas.width = Math.ceil(px * SCALE * 8);
            canvas.height = Math.ceil(px * SCALE * 2);
            const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
            ctx.font = font;
            const inkRange = (letter: string, x: number): [number, number] => {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              ctx.fillStyle = "#000";
              ctx.textBaseline = "alphabetic";
              ctx.fillText(letter, x, px * SCALE * 1.4);
              const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
              let lo = Infinity;
              let hi = -Infinity;
              for (let col = 0; col < canvas.width; col++) {
                for (let row = 0; row < canvas.height; row++) {
                  if (data[(row * canvas.width + col) * 4 + 3]! > 100) {
                    lo = Math.min(lo, col);
                    hi = Math.max(hi, col);
                    break;
                  }
                }
              }
              return [lo, hi];
            };
            const origin = px * SCALE;
            const cx = origin + ctx.measureText("Ti").width;
            const kx = origin + ctx.measureText("Tic").width;
            const c = inkRange("c", cx);
            const k = inkRange("k", kx);
            return k[0] - c[1] - 1;
          };
          const out: Record<string, number> = {};
          for (const px of [20, 24, 48, 72]) {
            out[`grenze-${px}`] = await gapFor("Tickertape Grenze", 600, px);
            out[`cook-${px}`] = await gapFor("Tickertape Blackletter", 700, px);
          }
          return out;
        });
        for (const px of [20, 24, 48, 72]) {
          // At least a quarter of a CSS pixel (one dot at 4x) of blank columns, so the two letters read as two.
          expect(result[`grenze-${px}`], `Grenze at ${px}`).toBeGreaterThanOrEqual(1);
        }
        // The old face is the reason for the change: its letters run closer than Grenze's at every size.
        for (const px of [20, 24, 48, 72]) expect(result[`cook-${px}`]!, `UnifrakturCook at ${px}`).toBeLessThan(result[`grenze-${px}`]!);
      } finally {
        await close();
      }
    });
  }
});

describe("Property 9: the header", () => {
  for (const size of SIZES) {
    test(`at ${size.name} wide the name and the links share one top edge, and the bar stays on one line`, { timeout: 60_000 }, async () => {
      const { page, close } = await open(size.width, size.height, "light");
      try {
        const facts = await page.evaluate(() => {
          const tops = [...document.querySelectorAll(".tt-brand, .tt-nav__link")]
            .filter((el) => getComputedStyle(el).display !== "none")
            .map((el) => ({ text: el.textContent, top: el.getBoundingClientRect().top, size: getComputedStyle(el).fontSize }));
          const bar = document.querySelector(".tt-header")!.getBoundingClientRect();
          const current = document.querySelector("[aria-current='page']")!;
          const after = getComputedStyle(current, "::after");
          return {
            tops,
            barHeight: bar.height,
            sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            currentWeight: getComputedStyle(current).fontWeight,
            currentLine: [after.height, after.backgroundColor],
            underline: getComputedStyle(current).textDecorationLine,
            brandFont: getComputedStyle(document.querySelector(".tt-brand")!).fontFamily,
          };
        });
        expect(new Set(facts.tops.map((t) => t.top)).size).toBe(1);
        expect(facts.barHeight).toBe(64);
        expect(facts.sideways).toBeLessThanOrEqual(0);
        expect(facts.currentWeight).toBe("600");
        expect(facts.currentLine).toEqual(["2px", BRASS]);
        expect(facts.underline).toBe("none");
        expect(facts.brandFont).toContain("Tickertape Grenze");
        const phone = size.width <= 600;
        expect(facts.tops.map((t) => t.text)).toEqual(phone ? ["Tickertape", "Story dispenser", "Morning Paper"] : ["Tickertape", "Site", "Story dispenser", "Morning Paper"]);
        expect(facts.tops[0]!.size).toBe(phone ? "20px" : "24px");
      } finally {
        await close();
      }
    });
  }
});

describe("Property 10: the focus ring", () => {
  test("a link, a button, a switch and a field each show a 2 px brass ring 3 px away on keyboard focus", { timeout: 60_000 }, async () => {
    const { page, close } = await open(1920, 1080, "light");
    try {
      const seen = new Map<string, { width: string; offset: string; colour: string }>();
      for (let i = 0; i < 14; i++) {
        await page.keyboard.press("Tab");
        const fact = await page.evaluate(() => {
          const el = document.activeElement!;
          const s = getComputedStyle(el);
          const kind = el.getAttribute("role") === "switch" ? "switch" : el.tagName.toLowerCase();
          return { kind, width: s.outlineWidth, offset: s.outlineOffset, colour: s.outlineColor };
        });
        seen.set(fact.kind, fact);
      }
      for (const kind of ["a", "button", "switch", "input"]) {
        expect(seen.get(kind), kind).toEqual({ kind, width: "2px", offset: "3px", colour: BRASS });
      }
    } finally {
      await close();
    }
  });
});

describe("Property 11: buttons and the lever", () => {
  for (const look of LOOKS) {
    test(`${look}: key edge, hover, press, secondary size, disabled, lever size and accessible name`, { timeout: 60_000 }, async () => {
      const { page, close } = await open(1920, 1080, look);
      try {
        const primary = page.locator("[data-sample=primary]");
        const edge = look === "light" ? "rgb(14, 12, 11)" : "rgb(140, 79, 42)";
        const shadow = await primary.evaluate((el) => getComputedStyle(el).boxShadow);
        expect(shadow).toContain(`${edge} 0px 4px 0px 0px`);
        await primary.hover();
        await page.waitForTimeout(250);
        expect(await primary.evaluate((el) => getComputedStyle(el).filter)).toBe("brightness(1.12)");
        await page.mouse.down();
        await page.waitForTimeout(250);
        const pressed = await primary.evaluate((el) => ({ transform: getComputedStyle(el).transform, shadow: getComputedStyle(el).boxShadow }));
        expect(pressed.transform).toBe("matrix(1, 0, 0, 1, 0, 3)");
        expect(pressed.shadow).toContain(`${edge} 0px 1px 0px 0px`);
        await page.mouse.up();
        await page.mouse.move(0, 0);

        const secondary = await page.locator("[data-sample=secondary]").evaluate((el) => {
          const s = getComputedStyle(el);
          return [s.height, s.borderRadius, s.fontSize, s.fontWeight];
        });
        expect(secondary).toEqual(["40px", "10px", "14px", "500"]);
        expect(await page.locator("[data-sample=primary-disabled]").evaluate((el) => getComputedStyle(el).opacity)).toBe("0.5");

        const lever = await page.locator(".tt-switch").first().evaluate((el) => {
          const slot = el.querySelector(".tt-switch__slot")!.getBoundingClientRect();
          const knob = el.querySelector(".tt-switch__knob")!.getBoundingClientRect();
          return { row: el.getBoundingClientRect().height, slot: [slot.width, slot.height], knob: [knob.width, knob.height], knobLeft: knob.left - slot.left };
        });
        expect(lever.row).toBeGreaterThanOrEqual(44);
        expect(lever.slot).toEqual([48, 26]);
        expect(lever.knob).toEqual([20, 20]);
        expect(lever.knobLeft).toBe(3);
        const on = await page.locator("[data-sample=on]").evaluate((el) => {
          const slot = el.querySelector(".tt-switch__slot")!.getBoundingClientRect();
          const knob = el.querySelector(".tt-switch__knob")!.getBoundingClientRect();
          return Math.round(knob.left - slot.left);
        });
        expect(on).toBe(25);
        // The state word is not part of the name, and a screen reader gets the state from the switch.
        expect(await page.getByRole("switch", { name: "Dark tales", exact: true }).count()).toBe(2);
        expect(await page.getByRole("switch", { name: "Dark tales", checked: true }).count()).toBe(1);
      } finally {
        await close();
      }
    });
  }
});

describe("Property 12: reduced motion", () => {
  test("with reduced motion no element has a transition or an animation", { timeout: 60_000 }, async () => {
    const { page, close } = await open(390, 844, "dark", "reduce");
    try {
      const moving = await page.evaluate(() =>
        [...document.querySelectorAll("*")]
          .filter((el) => {
            const s = getComputedStyle(el);
            return (s.animationName !== "none" && s.animationDuration !== "0s") || parseFloat(s.transitionDuration) > 0;
          })
          .map((el) => el.className || el.tagName),
      );
      expect(moving).toEqual([]);
    } finally {
      await close();
    }
  });

  test("without it the keys move in 80 ms and hovers fade in 150 ms", { timeout: 60_000 }, async () => {
    const { page, close } = await open(1920, 1080, "light");
    try {
      const timing = await page.evaluate(() => {
        const read = (sel: string) => getComputedStyle(document.querySelector(sel)!).transitionDuration;
        return [read("[data-sample=primary]"), read(".tt-nav__link"), read(".tt-switch__knob")];
      });
      expect(timing[0]).toContain("0.08s");
      expect(timing[0]).toContain("0.15s");
      expect(timing[1]).toContain("0.15s");
      expect(timing[2]).toBe("0.15s");
    } finally {
      await close();
    }
  });
});

describe("Fixture pictures", () => {
  const folder = process.env["TT_PICTURES"];
  for (const size of SIZES) {
    for (const look of LOOKS) {
      test.skipIf(folder === undefined)(`${look} at ${size.name} wide`, { timeout: 60_000 }, async () => {
        const { page, close } = await open(size.width, size.height, look);
        try {
          const file = join(folder!, `frame-${look}-${size.name}.png`);
          mkdirSync(dirname(file), { recursive: true });
          await page.screenshot({ path: file, fullPage: true });
        } finally {
          await close();
        }
      });
    }
  }
});
