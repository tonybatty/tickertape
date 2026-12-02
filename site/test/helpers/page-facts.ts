import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "playwright";
import { REPO_URL } from "../../src/copy";

// Reads facts out of the Built_Page's HTML and out of Chromium. No decisions of the site are made here.

export function decodeEntities(text: string): string {
  return text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}

/** Every `href` and `src` value. A value in another quoting style fails by name, so it cannot be skipped. */
export function readLinks(html: string): string[] {
  const bad = /\b(?:href|src)=(?!")/.exec(html);
  if (bad !== null) throw new Error(`A link is not written with double quotes: ${html.slice(bad.index, bad.index + 40)}`);
  return [...html.matchAll(/\b(?:href|src)="([^"]*)"/g)].map((m) => decodeEntities(m[1]!));
}

export interface Anchor {
  href: string;
  rel: string;
  target: string;
  text: string;
}

export function readAnchors(html: string): Anchor[] {
  return [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => {
    const attr = (name: string): string => decodeEntities(new RegExp(`\\b${name}="([^"]*)"`).exec(m[1]!)?.[1] ?? "");
    return { href: attr("href"), rel: attr("rel"), target: attr("target"), text: decodeEntities(m[2]!.replace(/<[^>]*>/g, "").trim()) };
  });
}

/** The text of the `<pre><code>` block, with its entities decoded. */
export function readCodeBlock(html: string): string {
  const match = /<pre\b[^>]*><code>([\s\S]*?)<\/code><\/pre>/.exec(html);
  if (match === null) throw new Error("The page has no <pre><code> block.");
  return decodeEntities(match[1]!);
}

export interface LinkContext {
  /** `siteBase()`. */
  base: string;
  /** Paths of the site's build output, relative to its folder. */
  files: ReadonlySet<string>;
  /** Paths of each app's build output. */
  apps: { stories: ReadonlySet<string>; paper: ReadonlySet<string> };
  /** The addresses of the two apps, `appLink(...)`. */
  appAddresses: { stories: string; paper: string };
  repoRoot: string;
  /** The page itself, for `#id` links. */
  html: string;
}

export type LinkKind = { kind: "file" | "app" | "repo" } | { defect: string };

export function classifyLink(value: string, ctx: LinkContext): LinkKind {
  if (value === "") return { defect: "empty" };
  if (value.startsWith("#")) {
    return ctx.html.includes(`id="${value.slice(1)}"`) ? { kind: "file" } : { defect: "no element has that id" };
  }
  if (value.startsWith(ctx.base)) {
    for (const [name, address] of Object.entries(ctx.appAddresses)) {
      if (value === address) return ctx.apps[name as "stories" | "paper"].has("index.html") ? { kind: "app" } : { defect: `the ${name} build has no index.html` };
    }
    let path = value.slice(ctx.base.length).split(/[?#]/)[0]!;
    if (path === "" || path.endsWith("/")) path += "index.html";
    return ctx.files.has(path) ? { kind: "file" } : { defect: `no file ${path} in the build` };
  }
  if (value === REPO_URL) return { kind: "repo" };
  for (const kind of ["tree", "blob"]) {
    const prefix = `${REPO_URL}/${kind}/master/`;
    if (value.startsWith(prefix)) {
      return existsSync(join(ctx.repoRoot, value.slice(prefix.length))) ? { kind: "repo" } : { defect: "the path is not in the repository" };
    }
  }
  return { defect: "not a file of the site, an app or the repository" };
}

/** WCAG relative luminance contrast of two `#rrggbb` colours. */
export function contrast(a: string, b: string): number {
  const luminance = (hex: string): number => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

export interface DotBitmap {
  width: number;
  height: number;
  data: Uint8Array;
}

/**
 * Reads every canvas under `[data-hello-paper]`, top to bottom, into one Bitmap of 1 bit a dot, ink 1, most significant bit first.
 * A dot is dark when its pixel is painted (alpha above 0) and its red is below 128: the kit paints ink as 0 and paper as 255.
 */
export async function canvasToBitmap(page: Page, dotsWide: number): Promise<DotBitmap> {
  const read = await page.evaluate((dots) => {
    const canvases = [...document.querySelectorAll<HTMLCanvasElement>("[data-hello-paper] canvas")];
    const rows: number[][] = [];
    for (const canvas of canvases) {
      const scale = canvas.width / dots;
      if (!Number.isInteger(scale) || scale < 1) return { error: `canvas width ${canvas.width} is not a whole number times ${dots}` };
      if (canvas.height % scale !== 0) return { error: `canvas height ${canvas.height} is not a multiple of ${scale}` };
      const context = canvas.getContext("2d");
      if (context === null) return { error: "no 2d context" };
      const image = context.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let y = 0; y < canvas.height / scale; y++) {
        const row: number[] = [];
        for (let x = 0; x < dots; x++) {
          const at = ((y * scale + Math.floor(scale / 2)) * canvas.width + x * scale + Math.floor(scale / 2)) * 4;
          row.push(image[at + 3]! > 0 && image[at]! < 128 ? 1 : 0);
        }
        rows.push(row);
      }
    }
    return { rows };
  }, dotsWide);
  if ("error" in read) throw new Error(read.error);
  const stride = Math.ceil(dotsWide / 8);
  const data = new Uint8Array(read.rows.length * stride);
  read.rows.forEach((row, y) => row.forEach((dot, x) => (data[y * stride + (x >> 3)]! |= dot << (7 - (x & 7)))));
  return { width: dotsWide, height: read.rows.length, data };
}

/** How many dark dots a bitmap holds. */
export function inkCount(bitmap: DotBitmap): number {
  let n = 0;
  for (const byte of bitmap.data) for (let bit = 0; bit < 8; bit++) n += (byte >> bit) & 1;
  return n;
}
