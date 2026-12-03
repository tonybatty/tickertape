import { chromium, type Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { buildSite, servePreview, type BuiltSite } from "./helpers/build-site";
import { launchOrExplain } from "./helpers/launch";

// Feature: machine-site, Properties 2 to 7, in Chromium: look, layout, type, tiles, code panel, first screen, header edge.
let browser: Browser;
let built: BuiltSite;
let server: { url: string; close(): Promise<void> };

beforeAll(async () => {
  browser = await launchOrExplain(() => chromium.launch({ headless: true }));
  built = await buildSite({ env: {} });
  server = await servePreview(built.outDir);
}, 120_000);

afterAll(async () => {
  try {
    await server?.close();
    await browser?.close();
  } finally {
    await built?.remove();
  }
}, 30_000);

interface Facts {
  look: string | null;
  sideways: number;
  h1: { size: string; family: string; align: string };
  lede: { size: string; weight: string; width: number };
  whoFor: { size: string; colour: string };
  dateline: { size: string; borderTop: string };
  browserLine: { size: string; style: string };
  tile: { radius: string; padding: string; name: string; nameSize: string; descSize: string; link: string; linkBg: string };
  pre: { bg: string; colour: string; radius: string; size: string };
  useH2: string;
  printerW: number;
  printerLeft: number;
  textRight: number;
  order: { head: number; paper: number; apps: number };
  firstScreenLinks: string[];
  brandTop: number;
  navTop: number[];
  footerBorder: string;
}

async function read(width: number, height: number): Promise<Facts> {
  const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: "block" });
  try {
    const page = await context.newPage();
    await page.goto(server.url);
    await page.waitForSelector("[data-hello-paper] .tt-paper canvas", { timeout: 10_000 });
    return await page.evaluate((viewH) => {
      const q = (s: string) => document.querySelector(s) as HTMLElement;
      const cs = (s: string) => getComputedStyle(q(s));
      const top = (s: string) => q(s).getBoundingClientRect().top;
      const card = q(".app-card");
      return {
        look: document.documentElement.getAttribute("data-look"),
        sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        h1: { size: cs("h1").fontSize, family: cs("h1").fontFamily, align: cs("h1").textAlign },
        lede: { size: cs(".lede").fontSize, weight: cs(".lede").fontWeight, width: q(".lede").getBoundingClientRect().width },
        whoFor: { size: cs("[data-slot='who-for']").fontSize, colour: cs("[data-slot='who-for']").color },
        dateline: { size: cs(".dateline").fontSize, borderTop: cs(".dateline").borderTopWidth },
        browserLine: { size: cs(".browser-line").fontSize, style: cs(".browser-line").fontStyle },
        tile: {
          radius: getComputedStyle(card).borderTopLeftRadius,
          padding: getComputedStyle(card).paddingTop,
          name: getComputedStyle(card.querySelector("h2")!).fontFamily,
          nameSize: getComputedStyle(card.querySelector("h2")!).fontSize,
          descSize: getComputedStyle(card.querySelector("p")!).fontSize,
          link: card.querySelector("a")!.className,
          linkBg: getComputedStyle(card.querySelector("a")!).backgroundColor,
        },
        pre: { bg: cs("pre").backgroundColor, colour: cs("pre").color, radius: cs("pre").borderTopLeftRadius, size: cs("pre").fontSize },
        useH2: `${cs(".use-it h2").fontSize}/${cs(".use-it h2").fontWeight}`,
        printerW: q(".hello").getBoundingClientRect().width,
        printerLeft: q(".hello").getBoundingClientRect().left,
        textRight: q(".lede").getBoundingClientRect().right,
        order: { head: top("h1"), paper: top(".hello"), apps: top(".apps") },
        firstScreenLinks: [...document.querySelectorAll("a")].filter((a) => a.getBoundingClientRect().top < viewH).map((a) => a.getAttribute("href") ?? ""),
        brandTop: q(".tt-brand").getBoundingClientRect().top,
        navTop: [...document.querySelectorAll(".tt-nav__link")].filter((a) => (a as HTMLElement).offsetParent !== null).map((a) => a.getBoundingClientRect().top),
        footerBorder: getComputedStyle(q(".site-footer")).borderTopWidth,
      };
    }, height);
  } finally {
    await context.close();
  }
}

describe("the front page in the machine look", () => {
  test("laptop 1920 by 1080: two columns, sizes, tiles, code panel", { timeout: 60_000 }, async () => {
    const f = await read(1920, 1080);
    expect(f.look).toBe("light");
    expect(f.sideways).toBe(0);
    expect(f.h1.size).toBe("72px");
    expect(f.h1.family).toContain("Tickertape Grenze");
    expect(f.h1.align).toMatch(/left|start/);
    expect(f.lede.size).toBe("32px");
    expect(f.lede.weight).toBe("600");
    expect(f.lede.width).toBeLessThanOrEqual(13 * 32 + 1);
    expect(f.whoFor.size).toBe("18px");
    expect(f.whoFor.colour).toBe("rgb(91, 85, 75)");
    expect(f.dateline).toEqual({ size: "13px", borderTop: "0px" });
    expect(f.browserLine).toEqual({ size: "14px", style: "normal" });
    expect(f.tile.radius).toBe("20px");
    expect(f.tile.padding).toBe("24px");
    expect(f.tile.name).toContain("Tickertape Grenze");
    expect(f.tile.nameSize).toBe("28px");
    expect(f.tile.descSize).toBe("15px");
    expect(f.tile.link).toContain("tt-button");
    expect(f.tile.linkBg).toBe("rgb(43, 39, 35)");
    expect(f.pre).toEqual({ bg: "rgb(43, 39, 35)", colour: "rgb(239, 231, 218)", radius: "12px", size: "12px" });
    expect(f.useH2).toBe("20px/600");
    expect(f.printerW).toBe(560);
    expect(f.printerLeft).toBeGreaterThan(f.textRight);
    expect(f.footerBorder).toBe("1px");
    expect(f.firstScreenLinks.filter((h) => /playground|gallery/.test(h))).toEqual([]);
    expect(f.navTop.every((t) => t === f.brandTop)).toBe(true);
  });

  test("phone 390: one column, name then printer then tiles, smaller type, no sideways scroll", { timeout: 60_000 }, async () => {
    const f = await read(390, 844);
    expect(f.sideways).toBe(0);
    expect(f.h1.size).toBe("52px");
    expect(f.lede.size).toBe("26px");
    expect(f.order.head).toBeLessThan(f.order.paper);
    expect(f.order.paper).toBeLessThan(f.order.apps);
    expect(f.firstScreenLinks.filter((h) => /playground|gallery/.test(h))).toEqual([]);
  });
});
