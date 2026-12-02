// Design pass pictures of the site (spec: design-pass-site). Run after `pnpm --filter @tickertape/site build`:
//   pnpm exec tsx site/scripts/design-shots.ts <round> <before|after>
// It serves site/dist with `vite preview` on 127.0.0.1 and takes four pictures with headless Chromium:
// laptop (1366x768) and phone (390x844), at first load and after the hello receipt has printed.
// Pictures go to records/design-pass/site/round<N>-<laptop|phone>-<first|printed>-<before|after>.png.
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";

const round = process.argv[2];
const stage = process.argv[3];
if (round === undefined || !/^[1-3]$/.test(round) || (stage !== "before" && stage !== "after")) {
  console.error("Usage: design-shots.ts <1|2|3> <before|after>");
  process.exit(1);
}

const SIZES = [
  { name: "laptop", width: 1366, height: 768 },
  { name: "phone", width: 390, height: 844 },
] as const;
const SITE_ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = fileURLToPath(new URL("../../records/design-pass/site/", import.meta.url));

await mkdir(OUT, { recursive: true });
const server = await preview({
  root: SITE_ROOT,
  logLevel: "silent",
  preview: { host: "127.0.0.1", port: 0, open: false },
});
const local = server.resolvedUrls?.local[0];
if (local === undefined) throw new Error("The preview server gave no address.");
const url = new URL(server.config.base, local).href;
const browser = await chromium.launch({ headless: true });
try {
  for (const size of SIZES) {
    const context = await browser.newContext({
      viewport: { width: size.width, height: size.height },
      deviceScaleFactor: 1,
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    await page.goto(url);
    await page.waitForSelector("[data-hello-paper] .tt-paper", { timeout: 10_000 });
    await page.screenshot({ path: `${OUT}round${round}-${size.name}-first-${stage}.png`, fullPage: true });
    // A tap finishes the feed (the page's own skip), then the paper is complete.
    await page.click("[data-hello-paper] .tt-paper");
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}round${round}-${size.name}-printed-${stage}.png`, fullPage: true });
    await context.close();
  }
} finally {
  await browser.close();
  await new Promise<void>((resolve) => server.httpServer.close(() => resolve()));
}
console.log(`Pictures for round ${round} (${stage}) are in ${OUT}`);
