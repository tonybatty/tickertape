import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, readdirSync, readFileSync, mkdtempSync, rmSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import type { Browser } from "playwright";

// Records a walk between the three pages and reads the background luminance of every frame (spec no-flash, design
// "Measuring a flash"). The decoder is the ffmpeg that Playwright installs for its own videos, so no new tool is needed.

export const VIEW = { width: 1440, height: 900 } as const;
/** A patch of bare desk left of the content column: x 60 to 72, y 400 to 412. */
const PATCH = { x: 60, y: 400, size: 12 } as const;
const FPS = 25;
/** Time to let a page settle after a click, and the part of it that is read as the settled colour. */
const SETTLE_MS = 1300;

export interface Walk {
  /** Grey level 0 to 255 of the patch, one per frame at 25 frames a second. */
  frames: number[];
  /** Click times in ms from the start of the recording, and the page each click leads to. */
  moves: { at: number; to: string }[];
  /** The pages in order, from the first. */
  pages: string[];
}

/** The ffmpeg that Playwright installed, or undefined when there is none. */
export function playwrightFfmpeg(): string | undefined {
  const root = process.env["PLAYWRIGHT_BROWSERS_PATH"] ?? join(homedir(), "Library/Caches/ms-playwright");
  const alt = join(homedir(), ".cache/ms-playwright");
  for (const base of [root, alt]) {
    if (!existsSync(base)) continue;
    for (const dir of readdirSync(base).filter((d) => d.startsWith("ffmpeg"))) {
      for (const name of ["ffmpeg-mac", "ffmpeg-linux", "ffmpeg-mac-arm64"]) {
        const file = join(base, dir, name);
        if (existsSync(file)) return file;
      }
    }
  }
  return undefined;
}

/** The mean grey of a small 8 bit PNG (colour type 0, 2 or 6). */
function pngMeanGrey(png: Buffer): number {
  let width = 0;
  let height = 0;
  let type = 0;
  const idat: Buffer[] = [];
  for (let at = 8; at < png.length; ) {
    const len = png.readUInt32BE(at);
    const name = png.toString("latin1", at + 4, at + 8);
    const body = png.subarray(at + 8, at + 8 + len);
    if (name === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      type = body[9]!;
    } else if (name === "IDAT") idat.push(body);
    at += 12 + len;
  }
  const bpp = type === 0 ? 1 : type === 2 ? 3 : 4;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const rows: Buffer[] = [];
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!;
    const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    const up = y > 0 ? rows[y - 1]! : Buffer.alloc(stride);
    for (let i = 0; i < stride; i++) {
      const left = i >= bpp ? line[i - bpp]! : 0;
      const upLeft = i >= bpp ? up[i - bpp]! : 0;
      let add = 0;
      if (filter === 1) add = left;
      else if (filter === 2) add = up[i]!;
      else if (filter === 3) add = (left + up[i]!) >> 1;
      else if (filter === 4) {
        const p = left + up[i]! - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up[i]!);
        const pc = Math.abs(p - upLeft);
        add = pa <= pb && pa <= pc ? left : pb <= pc ? up[i]! : upLeft;
      }
      line[i] = (line[i]! + add) & 255;
    }
    rows.push(line);
  }
  let sum = 0;
  for (const line of rows) for (let x = 0; x < width; x++) sum += bpp === 1 ? line[x]! : line[x * bpp]! * 0.299 + line[x * bpp + 1]! * 0.587 + line[x * bpp + 2]! * 0.114;
  return sum / (width * height);
}

/**
 * Mean grey of the patch in each frame of a video. Playwright's own ffmpeg has the crop filter and the PNG encoder
 * and nothing else, so the frames come out as small PNG files and are read here. Its videos are 25 frames a second.
 */
export function patchLuminance(video: string, ffmpeg: string): number[] {
  const dir = mkdtempSync(join(tmpdir(), "frames-"));
  try {
    execFileSync(ffmpeg, ["-v", "error", "-i", video, "-vf", `crop=${PATCH.size}:${PATCH.size}:${PATCH.x}:${PATCH.y}`, "-f", "image2", "-c:v", "png", join(dir, "f%05d.png")], { maxBuffer: 64 * 1024 * 1024 });
    return readdirSync(dir)
      .sort()
      .map((name) => pngMeanGrey(readFileSync(join(dir, name))));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Site, Story dispenser, Morning Paper, back to the site, in one look, with the cache off. `origin` is the served
 * artifact, `base` its folder. Returns the luminance frames and the click times.
 */
export async function recordWalk(browser: Browser, origin: string, base: string, look: "light" | "dark", ffmpeg: string, reduced = false, save?: string): Promise<Walk> {
  const dir = mkdtempSync(join(tmpdir(), "flash-"));
  const context = await browser.newContext({
    viewport: VIEW,
    recordVideo: { dir, size: VIEW },
    serviceWorkers: "block",
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  try {
    const dark = look === "dark";
    await context.addInitScript(
      ([isDark]) => {
        try {
          localStorage.setItem("stories.settings", JSON.stringify({ darkTales: isDark }));
          localStorage.setItem("paper.haunt", JSON.stringify(isDark));
        } catch {
          // a page with no storage keeps its default
        }
      },
      [dark] as const,
    );
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    const t0 = Date.now();
    const moves: Walk["moves"] = [];
    await page.goto(origin + base);
    await page.waitForSelector(".tt-header .tt-brand");
    await page.waitForTimeout(SETTLE_MS);
    const go = async (name: string, selector: string, url: RegExp): Promise<void> => {
      moves.push({ at: Date.now() - t0, to: name });
      await page.click(selector);
      await page.waitForURL(url);
      await page.waitForSelector(".tt-header .tt-brand");
      await page.waitForTimeout(SETTLE_MS);
    };
    await go("stories", '.tt-nav__link:has-text("Story dispenser")', /\/stories\/$/);
    await go("paper", '.tt-nav__link:has-text("Morning Paper")', /\/paper\/$/);
    await go("site", ".tt-brand", new RegExp(`${base.replace(/\//g, "\\/")}$`));
    const video = page.video();
    await context.close();
    const file = await video!.path();
    if (save !== undefined) copyFileSync(file, save);
    return { frames: patchLuminance(file, ffmpeg), moves, pages: ["site", "stories", "paper", "site"] };
  } finally {
    await context.close().catch(() => undefined);
    rmSync(dir, { recursive: true, force: true });
  }
}

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)]!;
};

const frameAt = (ms: number): number => Math.round((ms / 1000) * FPS);

export interface Excursion {
  move: string;
  from: number;
  to: number;
  /** The frame furthest outside the two pages, in grey levels beyond the nearer end (0 when none is). */
  overshoot: number;
  worstMs: number;
}

/**
 * For each move, the grey of the page before and the page after, and how far any frame in the move window lies
 * outside the range between them. The window runs from 300 ms before the click to 700 ms after it.
 */
export function excursions(walk: Walk): Excursion[] {
  const result: Excursion[] = [];
  const settledBefore = (at: number): number => median(walk.frames.slice(frameAt(at - 500), frameAt(at - 100)));
  const settledAfter = (at: number): number => median(walk.frames.slice(frameAt(at + SETTLE_MS - 400), frameAt(at + SETTLE_MS - 100)));
  for (const m of walk.moves) {
    const from = settledBefore(m.at);
    const to = settledAfter(m.at);
    const lo = Math.min(from, to);
    const hi = Math.max(from, to);
    let overshoot = 0;
    let worstMs = 0;
    for (let f = frameAt(m.at - 300); f <= frameAt(m.at + 700) && f < walk.frames.length; f++) {
      const v = walk.frames[f]!;
      const out = Math.max(lo - v, v - hi, 0);
      if (out > overshoot) {
        overshoot = out;
        worstMs = Math.round((f / FPS) * 1000) - m.at;
      }
    }
    result.push({ move: `${m.to}`, from, to, overshoot, worstMs });
  }
  return result;
}
