import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkArtifact } from "../../../kit/deploy/src/artifact.js";
import { readFolder } from "../../../kit/deploy/scripts/files.js";
import { STORIES } from "../../../story-library/src/data/index.js";
import { REJECTIONS } from "../../../story-library/src/data/rejections.js";
import { loadStories } from "../../../story-library/src/load.js";
import { buildArtifact, buildReleaseStories } from "../src/build-artifact.js";
import { routeFakes } from "../src/fakes.js";
import { servePages } from "../src/pages-server.js";

// Feature: prove-apps. The Prover. It builds the site and the two apps as the publish workflow does, assembles them,
// serves the Artifact under /tickertape/ and drives it in Chromium. Properties 1 and 3 to 7. Chromium only.

const BASE = "/tickertape/";
const SIZES = [
  { name: "laptop", width: 1366, height: 768 },
  { name: "phone", width: 390, height: 844 },
] as const;
const READY = "Your story is ready to read.";

interface PageCase {
  name: "site" | "stories" | "paper";
  path: string;
  /** The canvases of the screen printer on this page, once it has printed. */
  canvases: string;
  /** What shows from first load: the receipt area, or for the dispenser (whose paper hides until a print) its buttons. */
  area: string;
  /** From first load to a printed receipt. */
  print(page: Page): Promise<void>;
}

const PAGES: PageCase[] = [
  {
    name: "site",
    path: BASE,
    canvases: "[data-hello-paper] .tt-paper canvas",
    area: "[data-hello-paper] .tt-paper",
    // The site prints by itself. There is nothing to press.
    async print(page) {
      await page.waitForSelector("[data-hello-paper] .tt-paper canvas", { timeout: 10_000 });
      await settled(page, "[data-hello-paper] .tt-paper canvas");
    },
  },
  {
    name: "stories",
    path: `${BASE}stories/`,
    canvases: '[data-testid="receipt"] [aria-hidden="true"] canvas',
    area: 'button[aria-label$="Choose a 5 minute story"]',
    async print(page) {
      // Choosing a length prints nothing; Print story prints (print-controls spec, Requirement 1.2).
      await page.getByRole("button", { name: "Choose a 5 minute story" }).click();
      await page.getByRole("button", { name: "Print story" }).click();
      await page.getByText(READY).waitFor({ timeout: 30_000 });
    },
  },
  {
    name: "paper",
    path: `${BASE}paper/`,
    canvases: '[data-testid="screen-paper"] canvas',
    area: '[data-testid="screen-paper"]',
    async print(page) {
      // The press waits with no paper until Print is pressed (press-feeding).
      await page.waitForSelector('[data-testid="machine-waiting"]', { timeout: 20_000 });
      await page.locator('[data-testid="print-button"] button').click();
      await page.waitForSelector('[data-testid="screen-paper"][data-slip="done"]', { timeout: 30_000 });
    },
  },
];
const APPS = PAGES.filter((p) => p.name !== "site");

let scratch = "";
let pagesFolder = "";
let server: { origin: string; close(): Promise<void> };
let browser: Browser;

beforeAll(async () => {
  scratch = mkdtempSync(join(tmpdir(), "prove-"));
  pagesFolder = await buildArtifact(scratch);
  server = await servePages(pagesFolder, BASE);
  // Any name but 127.0.0.1 fails to resolve, so a request that skips the route fakes cannot reach the network.
  browser = await chromium.launch({ headless: true, args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
}, 240_000);

afterAll(async () => {
  await browser?.close().catch(() => undefined);
  await server?.close().catch(() => undefined);
  if (scratch !== "") rmSync(scratch, { recursive: true, force: true });
});

/** Dark dots on the canvases that match the selector. */
function ink(page: Page, selector: string): Promise<number> {
  return page.evaluate((sel) => {
    let count = 0;
    for (const canvas of Array.from(document.querySelectorAll<HTMLCanvasElement>(sel))) {
      const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 0; i < data.length; i += 4) if (data[i + 3]! > 0 && data[i]! < 128 && data[i + 1]! < 128 && data[i + 2]! < 128) count += 1;
    }
    return count;
  }, selector);
}

/** Wait until the ink has stopped growing for 600 ms, so the receipt is whole before it is judged. */
async function settled(page: Page, selector: string): Promise<void> {
  let last = -1;
  let steady = 0;
  for (let i = 0; i < 60 && steady < 3; i += 1) {
    const now = await ink(page, selector);
    steady = now === last && now > 0 ? steady + 1 : 0;
    last = now;
    await page.waitForTimeout(200);
  }
}

interface Watch {
  problems: string[];
}

/** Collect page errors, console errors and every request that is not to 127.0.0.1. */
function watch(context: BrowserContext, page: Page, blocked: string[], options: { offline?: boolean } = {}): Watch {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    // Offline, the two feeds fail to load. That is the expected state, and the paper says so on its page.
    if (options.offline === true && /Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(message.text())) return;
    problems.push(`console error: ${message.text()}`);
  });
  context.on("request", (request) => {
    const url = request.url();
    if (new URL(url).hostname !== "127.0.0.1" && !url.startsWith("data:") && !url.startsWith("blob:")) blocked.push(url);
  });
  return { problems };
}

async function newContext(size: (typeof SIZES)[number], options: { serviceWorkers: "allow" | "block" }): Promise<{ context: BrowserContext; blocked: string[] }> {
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, serviceWorkers: options.serviceWorkers });
  const blocked = await routeFakes(context);
  return { context, blocked };
}

/** Request URLs that left 127.0.0.1 and were not one of the two feeds the fakes answer. */
const strays = (all: string[], aborted: string[]): string[] =>
  all.filter((url) => !url.startsWith("https://api.open-meteo.com/v1/forecast") && !url.startsWith("https://api.wikimedia.org/feed/v1/")).concat(aborted);

describe("Property 1: the Artifact is sound", () => {
  it("has no defect when checked as the publish workflow checks it (Requirements 1.1, 1.2)", () => {
    expect(checkArtifact(readFolder(pagesFolder))).toEqual([]);
  });
});

describe("Property 3: first load to a printed receipt", () => {
  for (const page of PAGES) {
    for (const size of SIZES) {
      it(`${page.name} at ${size.name}: prints a receipt with ink, no stray request, no error, no sideways scroll (Requirements 2.1 to 2.5)`, async () => {
        const { context, blocked } = await newContext(size, { serviceWorkers: "block" });
        const seen: string[] = [];
        const p = await context.newPage();
        const w = watch(context, p, seen);
        try {
          const response = await p.goto(server.origin + page.path);
          expect(response?.status()).toBe(200);
          await page.print(p);
          expect(await ink(p, page.canvases)).toBeGreaterThan(500);
          const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          expect(overflow, "horizontal scroll in pixels").toBeLessThanOrEqual(0);
          expect(strays(seen, blocked)).toEqual([]);
          expect(w.problems).toEqual([]);
        } finally {
          await context.close();
        }
      }, 90_000);
    }
  }
});

describe("Fix: the shared header fits a 320 px phone (spec machine-frame, narrow header amendment)", () => {
  for (const page of PAGES) {
    for (const look of ["light", "dark"] as const) {
      for (const width of [320, 390] as number[]) {
        it(`${page.name} in the ${look} look at ${width} px: no sideways scroll, the header on one line`, async () => {
          const { context } = await newContext({ name: "phone", width: width as 390, height: 844 }, { serviceWorkers: "block" });
          const p = await context.newPage();
          try {
            await p.goto(server.origin + page.path);
            await p.waitForSelector(".tt-header .tt-brand");
            await p.evaluate((value) => document.documentElement.setAttribute("data-look", value), look);
            await p.evaluate(() => document.fonts.ready);
            const facts = await p.evaluate(() => {
              const root = document.documentElement;
              const boxes = Array.from(document.querySelectorAll(".tt-header__inner > *, .tt-nav__link")).filter((el) => el.getClientRects().length > 0);
              const tops = new Set(boxes.map((el) => Math.round(el.getBoundingClientRect().top)));
              return { overflow: root.scrollWidth - root.clientWidth, tops: tops.size, right: Math.max(...boxes.map((el) => el.getBoundingClientRect().right)) };
            });
            // Set TT_PICTURES to a folder to write a picture of the Morning Paper header at 320 px there.
            if (process.env["TT_PICTURES"] !== undefined && page.name === "paper" && width === 320) {
              await p.screenshot({ path: join(process.env["TT_PICTURES"], `${process.env["TT_NAME"] ?? "shot"}-paper-header-320-${look}.png`), clip: { x: 0, y: 0, width: 320, height: 120 } });
            }
            expect(facts.overflow, "scrollWidth minus clientWidth").toBeLessThanOrEqual(0);
            expect(facts.tops, "distinct top edges in the header").toBe(1);
            expect(facts.right).toBeLessThanOrEqual(width);
          } finally {
            await context.close();
          }
        }, 60_000);
      }
    }
  }
});

/** Load the app online, wait for its worker to be active, and reload once so the worker controls the page. */
async function installWorker(p: Page, url: string): Promise<void> {
  await p.goto(url);
  await p.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    if (registration.active?.state !== "activated") {
      await new Promise<void>((resolve) => {
        const worker = registration.active;
        if (worker === null) return resolve();
        worker.addEventListener("statechange", () => worker.state === "activated" && resolve());
      });
    }
  });
  await p.reload();
  await p.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 10_000 });
}

describe("Property 4: an app prints again offline", () => {
  for (const page of APPS) {
    for (const size of SIZES) {
      it(`${page.name} at ${size.name}: loaded once online, then reloaded offline, it prints (Requirements 3.1, 3.2)`, async () => {
        const { context, blocked } = await newContext(size, { serviceWorkers: "allow" });
        const seen: string[] = [];
        const p = await context.newPage();
        try {
          await installWorker(p, server.origin + page.path);
          await context.setOffline(true);
          const w = watch(context, p, seen, { offline: true });
          await p.reload();
          await page.print(p);
          expect(await ink(p, page.canvases)).toBeGreaterThan(500);
          expect(strays(seen, blocked)).toEqual([]);
          expect(w.problems).toEqual([]);
        } finally {
          await context.close();
        }
      }, 90_000);
    }
  }
});

describe("Property 5: the site offline", () => {
  it("has no service worker, so a reload with no network fails in the browser's own way (Requirement 3.3)", async () => {
    const { context } = await newContext(SIZES[0], { serviceWorkers: "allow" });
    const p = await context.newPage();
    try {
      await p.goto(server.origin + BASE);
      expect(await p.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
      await context.setOffline(true);
      await expect(p.reload()).rejects.toThrow(/ERR_INTERNET_DISCONNECTED/);
    } finally {
      await context.close();
    }
  }, 60_000);
});

describe("Property 6: addresses survive a pasted link and a refresh", () => {
  for (const page of PAGES) {
    it(`${page.name}: a fresh page and a refresh both give 200 and the receipt area (Requirement 4.1)`, async () => {
      const { context } = await newContext(SIZES[1], { serviceWorkers: "block" });
      try {
        const p = await context.newPage();
        const first = await p.goto(server.origin + page.path);
        expect(first?.status()).toBe(200);
        await p.waitForSelector(page.area, { timeout: 20_000 });
        const again = await p.reload();
        expect(again?.status()).toBe(200);
        await p.waitForSelector(page.area, { timeout: 20_000 });
        // The address with no closing slash is sent to the one with it, as GitHub Pages does.
        const bare = await p.goto(server.origin + page.path.replace(/\/$/, ""));
        expect(bare?.status()).toBe(200);
      } finally {
        await context.close();
      }
    }, 90_000);
  }
});

describe("Property 7: a missing address gives the 404 page", () => {
  for (const path of [`${BASE}nope`, `${BASE}stories/nope`, `${BASE}paper/a/b`, `${BASE}a/b/c/d`]) {
    it(`${path} says so and links home (Requirements 4.2, 4.3)`, async () => {
      const { context } = await newContext(SIZES[1], { serviceWorkers: "block" });
      try {
        const p = await context.newPage();
        const response = await p.goto(server.origin + path);
        expect(response?.status()).toBe(404);
        await p.getByRole("heading", { name: "We could not find that page" }).waitFor({ timeout: 5000 });
        // The page must be styled the same at any depth: it loads no relative address.
        const relative = await p.evaluate(() =>
          Array.from(document.querySelectorAll("[href], [src]")).map((el) => el.getAttribute("href") ?? el.getAttribute("src") ?? "").filter((a) => a !== "" && !a.startsWith("/") && !/^[a-z]+:/.test(a)),
        );
        expect(relative).toEqual([]);
        await p.getByRole("link", { name: "Go to Tickertape" }).click();
        await p.waitForURL(server.origin + BASE);
        await p.waitForSelector(PAGES[0]!.area, { timeout: 10_000 });
      } finally {
        await context.close();
      }
    }, 60_000);
  }
});

describe("the release Story dispenser with the real reviews and rejections", () => {
  it("prints a reviewed story from each shelf, ships no unreviewed or rejected story, and raises no error", async () => {
    const reviewed = loadStories({ release: true });
    expect(reviewed.length).toBeGreaterThan(0);
    const shipped = new Set(reviewed.map((s) => s.id));
    const rejected = new Set(REJECTIONS.map((r) => r.id));
    for (const id of shipped) expect(rejected.has(id), `${id} is shipped and rejected`).toBe(false);

    const folder = await buildReleaseStories(scratch);
    // The built page holds every story it can show, by id. A story that is not reviewed, or is rejected, must not be in it.
    const bundle = readdirSync(join(folder, "stories", "assets"), { recursive: true, encoding: "utf8" })
      .filter((f) => f.endsWith(".js"))
      .map((f) => readFileSync(join(folder, "stories", "assets", f), "utf8"))
      .join("\n");
    for (const story of STORIES) {
      expect(bundle.includes(JSON.stringify(story.id)), `${story.id} in the release bundle`).toBe(shipped.has(story.id));
    }

    const release = await servePages(folder, BASE);
    const { context } = await newContext(SIZES[1], { serviceWorkers: "block" });
    try {
      const p = await context.newPage();
      const w = watch(context, p, []);
      await p.goto(release.origin + `${BASE}stories/`);
      // The dispenser picks any reviewed story on the shelf it is asked for, so one click per shelf.
      for (const shelf of [...new Set(reviewed.map((s) => s.shelf))]) {
        await p.getByRole("button", { name: `Choose a ${shelf} minute story` }).click();
        await p.getByRole("button", { name: "Print story" }).click();
        await p.getByText(READY).waitFor({ timeout: 30_000 });
        const printed = await p.locator(".tt-reader-text").innerText();
        const onShelf = reviewed.filter((s) => s.shelf === shelf);
        const shown = onShelf.filter((s) => printed.includes(s.title));
        expect(shown.length, `shelf ${shelf}: exactly one reviewed story on the receipt`).toBe(1);
        for (const other of STORIES.filter((s) => s.title !== shown[0]!.title)) {
          expect(printed.includes(other.title), `${other.id} on the receipt of ${shown[0]!.id}`).toBe(false);
        }
        expect(await p.getByText("This build has no stories yet.").count()).toBe(0);
      }
      expect(w.problems).toEqual([]);
    } finally {
      await context.close();
      await release.close();
    }
  }, 180_000);
});
