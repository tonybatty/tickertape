import { readFileSync } from "node:fs";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchChromium, startApp } from "./harness.js";

// Feature: paper-page-finish, Properties 1, 5 and 6. The Print paper button while it prints, the dark look switches and the form,
// measured as computed styles and boxes at 1920 by 1080, 1440 by 900 and 390 wide, in the light look and the Daily Haunt.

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
const SIZES = [
  [1920, 1080],
  [1440, 900],
  [390, 844],
] as const;

async function open(width: number, height: number, dark: boolean): Promise<Page> {
  const context = await browser!.newContext({ viewport: { width, height }, reducedMotion: "no-preference", serviceWorkers: "block" });
  await context.route("**/*", async (route) => {
    const host = new URL(route.request().url()).hostname;
    if (host === "127.0.0.1") return route.continue();
    if (host === "api.open-meteo.com") return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(WEATHER) });
    if (host === "api.wikimedia.org") return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: NEWS });
    return route.abort();
  });
  const page = await context.newPage();
  await page.goto(app!.url);
  const haunt = page.getByRole("switch", { name: "Daily Haunt" });
  await haunt.waitFor();
  if (dark) await haunt.check();
  await page.waitForSelector(dark ? ".desk.haunt" : ".desk:not(.haunt)");
  await page.waitForSelector(".paper-form .fits p");
  return page;
}

for (const dark of [false, true]) {
  describe(`${dark ? "Daily Haunt" : "light look"}`, () => {
    for (const [w, h] of SIZES) {
      it(`${w} wide: the form is even`, async () => {
        const page = await open(w, h, dark);
        try {
          const f = await page.evaluate(() => {
            const box = (e: Element) => e.getBoundingClientRect();
            const css = (e: Element) => getComputedStyle(e);
            const form = document.querySelector(".paper-form")!;
            const place = document.querySelector<HTMLSelectElement>("#paper-place")!;
            const loc = place.parentElement!.querySelector("button")!;
            const placeLabel = document.querySelector("label[for=paper-place]")!;
            const noteLabel = document.querySelector("label[for=paper-note]")!;
            const legend = document.querySelector(".sections legend")!;
            const intro = document.querySelector(".sections-intro")!;
            const length = document.querySelector("#paper-length")!;
            const fits = document.querySelector(".fits p")!;
            const probe = document.createElement("canvas").getContext("2d")!;
            probe.font = `${css(place).fontSize} ${css(place).fontFamily}`;
            const label = place.options[place.selectedIndex]!.text;
            const font = (e: Element) => [css(e).fontSize, css(e).fontWeight, css(e).color].join("|");
            return {
              locHeight: box(loc).height,
              locOneLine: box(loc).height < 60 && css(loc).whiteSpace === "nowrap",
              locTop: box(loc).top,
              placeBottom: box(place).bottom,
              locWidth: box(loc).width,
              placeWidth: box(place).width,
              textRoom: box(place).width - 12 - 28 - probe.measureText(label).width,
              labels: [font(placeLabel), font(noteLabel), font(legend)],
              introFont: [css(intro).fontSize, css(intro).color],
              fitsInside: form.contains(fits),
              fitsGap: box(fits).top - box(length).bottom,
              fitsFont: [css(fits).fontSize, css(fits).color],
              secondary: css(document.querySelector(".order-intro")!).color,
            };
          });
          expect(f.locHeight).toBeGreaterThanOrEqual(44);
          expect(f.locOneLine).toBe(true);
          expect(f.textRoom).toBeGreaterThan(0);
          if (w < 600) {
            expect(f.locTop).toBeGreaterThanOrEqual(f.placeBottom);
            expect(Math.abs(f.locWidth - f.placeWidth)).toBeLessThanOrEqual(1);
          }
          expect(f.labels[2]).toBe(f.labels[0]);
          expect(f.labels[1]).toBe(f.labels[0]);
          expect(f.introFont).toEqual(["14px", f.secondary]);
          expect(f.fitsInside).toBe(true);
          expect(Math.abs(f.fitsGap - 8)).toBeLessThanOrEqual(1);
          expect(f.fitsFont).toEqual(["14px", f.secondary]);
        } finally {
          await page.context().close();
        }
      });
    }

    it("the switches have the specified colours", async () => {
      const page = await open(1440, 900, dark);
      try {
        const read = () =>
          page.evaluate(() =>
            [...document.querySelectorAll<HTMLInputElement>(".haunt-switch input")].map((i) => ({
              on: i.checked,
              track: getComputedStyle(i).backgroundColor,
              edge: getComputedStyle(i).boxShadow,
              knob: getComputedStyle(i, "::after").backgroundColor,
              knobImage: getComputedStyle(i, "::after").backgroundImage,
              move: getComputedStyle(i, "::after").transform,
            })),
          );
        await page.locator("input[data-section]").first().uncheck();
        await page.waitForTimeout(500); // the 150 ms switch transition
        const sw = await read();
        expect(sw.some((s) => s.on)).toBe(true);
        expect(sw.some((s) => !s.on)).toBe(true);
        for (const s of sw) {
          if (dark) {
            if (s.on) {
              expect([s.track, s.knob, s.move]).toEqual(["rgb(143, 123, 82)", "rgb(230, 205, 147)", expect.stringContaining("22")]);
            } else {
              expect([s.track, s.knob]).toEqual(["rgb(42, 39, 46)", "rgb(109, 99, 82)"]);
              expect(s.edge).toContain("rgb(58, 53, 64)");
              expect(s.move).toBe("none");
            }
          } else {
            // Light look: unchanged from the slot tokens and the brass knob.
            expect(s.track).toBe(s.on ? "rgb(58, 52, 45)" : "rgb(207, 199, 184)");
            expect(s.knob).toBe("rgba(0, 0, 0, 0)");
            expect(s.knobImage).toContain("radial-gradient");
          }
        }
      } finally {
        await page.context().close();
      }
    });

    it("Print paper stays opaque in its own colours while it prints, with a 3 px strip", async () => {
      const page = await open(390, 844, dark);
      try {
        const before = await page.evaluate(() => getComputedStyle(document.querySelector(".print-bar .tt-print")!).backgroundColor);
        await page.getByTestId("print-button").locator("button").click();
        await page.waitForFunction(() => document.querySelector<HTMLButtonElement>(".print-bar .tt-print")?.disabled === true);
        // Wait for the first bytes to be sent, not a fixed time: on a loaded CI runner 600 ms can pass at 0 percent.
        await page.waitForFunction(() => {
          const b = document.querySelector<HTMLButtonElement>(".print-bar .tt-print");
          return b?.disabled === true && parseFloat(getComputedStyle(b, "::after").width) > 0;
        }, undefined, { timeout: 30_000 });
        const f = await page.evaluate(() => {
          const b = document.querySelector<HTMLButtonElement>(".print-bar .tt-print")!;
          const bar = document.querySelector(".print-bar")!;
          const r = b.getBoundingClientRect();
          const strip = getComputedStyle(b, "::after");
          const end = document.elementsFromPoint(r.left + 1, r.top + r.height / 2).map((e) => e.className);
          return {
            label: b.textContent,
            opacity: getComputedStyle(b).opacity,
            filter: getComputedStyle(b).filter,
            background: getComputedStyle(b).backgroundColor,
            stripHeight: strip.height,
            stripWidth: parseFloat(strip.width),
            stripColour: strip.backgroundColor,
            barBlur: getComputedStyle(bar).backdropFilter,
            barBackground: getComputedStyle(bar).backgroundColor,
            top: end[0],
          };
        });
        expect(f.label).toBe("Printing");
        expect(f.opacity).toBe("1");
        expect(f.filter).toBe("none");
        expect(f.background).toBe(before);
        expect(f.stripHeight).toBe("3px");
        expect(f.stripWidth).toBeGreaterThan(0);
        expect(f.stripColour).toBe(dark ? "rgb(154, 79, 36)" : "rgb(184, 146, 79)");
        expect(f.barBlur).toBe("none");
        expect(f.barBackground).not.toMatch(/rgba\(.*, 0\)/);
        expect(f.top).toContain("tt-print");
        await page.waitForFunction(() => document.querySelector(".print-bar .tt-print")?.textContent === "Print paper", undefined, { timeout: 60_000 });
      } finally {
        await page.context().close();
      }
    }, 90_000);
  });
}
