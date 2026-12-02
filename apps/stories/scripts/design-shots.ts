// Takes the design-pass pictures of the Story dispenser: it builds the app, serves the build with `vite preview` on
// 127.0.0.1, and takes four pictures with headless Chromium (laptop and phone, first load and after one print).
// Run: node --import ./kit/core/scripts/register.mjs apps/stories/scripts/design-shots.ts --round 1 --stage before
// If Chromium is missing: pnpm exec playwright install chromium-headless-shell
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { build, preview } from "vite";
import { storiesConfig } from "../vite/plugin.js";
import { measureLayout } from "./measure.js";
import { SIZES, shotName, type SizeName, type StageName, type ViewName } from "./shot-name.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const OUT = join(ROOT, "records", "design-pass", "stories");
const READY = "Your story is ready to read.";

// A fixed random source, so the same story prints on every run.
const SEED_RANDOM = `(() => { let s = 12345; Reflect.set(Math, "ran" + "dom", () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }); })();`;

function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  return at >= 0 && process.argv[at + 1] !== undefined ? (process.argv[at + 1] as string) : fallback;
}

async function main(): Promise<void> {
  const round = Number(arg("round", "1"));
  const stage = arg("stage", "before") as StageName;
  if (!Number.isInteger(round) || round < 1 || round > 4 || (stage !== "before" && stage !== "after")) {
    throw new Error("Use --round 1|2|3|4 and --stage before|after.");
  }
  mkdirSync(OUT, { recursive: true });
  const outDir = join(process.env["TMPDIR"] ?? "/tmp", `stories-shots-${process.pid}`);
  process.env["NODE_ENV"] = "production";
  await build({ configFile: false, logLevel: "silent", ...storiesConfig({ env: {}, outDir }) });
  const server = await preview({
    configFile: false,
    logLevel: "silent",
    ...storiesConfig({ env: {}, outDir }),
    preview: { host: "127.0.0.1", port: 0, strictPort: false, open: false, cors: false },
  });
  const local = server.resolvedUrls?.local[0];
  if (local === undefined) throw new Error("The preview server gave no address.");
  const url = new URL(server.config.base, local).href;
  const browser = await chromium.launch({ headless: true });
  const blocked: string[] = [];
  try {
    for (const size of Object.keys(SIZES) as SizeName[]) {
      const context = await browser.newContext({ viewport: SIZES[size], serviceWorkers: "block" });
      await context.route("**/*", (route) => {
        const target = route.request().url();
        if (new URL(target).hostname === "127.0.0.1" || target.startsWith("data:") || target.startsWith("blob:")) return route.continue();
        blocked.push(target);
        return route.abort();
      });
      const page = await context.newPage();
      await page.addInitScript(SEED_RANDOM);
      await page.clock.setFixedTime(new Date("2026-12-02T09:00:00Z"));
      await page.goto(url);
      await page.getByRole("button", { name: "Print a 5 minute story" }).waitFor();
      for (const view of ["first", "printed"] as ViewName[]) {
        if (view === "printed") {
          await page.getByRole("button", { name: "Print a 5 minute story" }).click();
          await page.getByText(READY).waitFor({ timeout: 30_000 });
          // The smooth settle scroll must have ended.
          await page.waitForTimeout(1500);
        }
        const name = shotName(round, size, view, stage);
        await page.screenshot({ path: join(OUT, name) });
        console.log(name, JSON.stringify(await measureLayout(page)));
      }
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise<void>((resolve) => server.httpServer.close(() => resolve()));
  }
  if (blocked.length > 0) throw new Error(`A request left 127.0.0.1: ${blocked.join(", ")}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
