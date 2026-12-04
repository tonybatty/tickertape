import AxeBuilder from "@axe-core/playwright";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Browser } from "playwright";

// Shared by the accessibility, speed and link-preview check (feature a11y-speed-previews) and its report script.

export const BASE = "/tickertape/";
export const SITE = "https://tonybatty.github.io/tickertape/";
export const PAGES = [
  { name: "site", path: BASE, file: "index.html" },
  { name: "stories", path: `${BASE}stories/`, file: "stories/index.html" },
  { name: "paper", path: `${BASE}paper/`, file: "paper/index.html" },
  { name: "playground", path: `${BASE}playground/`, file: "playground/index.html" },
  { name: "gallery", path: `${BASE}gallery/`, file: "gallery/index.html" },
] as const;
export const WIDTHS = [
  { width: 390, height: 844 },
  { width: 1920, height: 1080 },
] as const;

export interface AxeCounts {
  critical: number;
  serious: number;
  moderate: number;
  minor: number;
  ids: string[];
}

export async function axeCounts(browser: Browser, origin: string, path: string, size: { width: number; height: number }): Promise<AxeCounts> {
  const context = await browser.newContext({ viewport: size, serviceWorkers: "block" });
  try {
    const page = await context.newPage();
    await page.goto(origin + path, { waitUntil: "networkidle" });
    const { violations } = await new AxeBuilder({ page }).analyze();
    const count = (impact: string): number => violations.filter((v) => v.impact === impact).length;
    return {
      critical: count("critical"),
      serious: count("serious"),
      moderate: count("moderate"),
      minor: count("minor"),
      ids: violations.map((v) => `${v.impact}:${v.id}(${v.nodes.length})`),
    };
  } finally {
    await context.close();
  }
}

export interface LoadNumbers {
  requests: number;
  transferKB: number;
  lcpMs: number;
  loadMs: number;
  biggest: Array<{ url: string; kb: number }>;
}

/** First load with the cache off: every response counted, its encoded size summed, LCP from the browser. */
export async function loadNumbers(browser: Browser, origin: string, path: string, size: { width: number; height: number }): Promise<LoadNumbers> {
  const context = await browser.newContext({ viewport: size, serviceWorkers: "block" });
  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    const sizes = new Map<string, number>();
    const urls = new Map<string, string>();
    cdp.on("Network.requestWillBeSent", (e: { requestId: string; request: { url: string } }) => urls.set(e.requestId, e.request.url));
    cdp.on("Network.loadingFinished", (e: { requestId: string; encodedDataLength: number }) => sizes.set(e.requestId, e.encodedDataLength));
    await page.addInitScript(() => {
      const w = window as unknown as { __lcp: number };
      w.__lcp = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) w.__lcp = entry.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    await page.goto(origin + path, { waitUntil: "load" });
    await page.waitForLoadState("networkidle");
    const t = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
      return { lcp: (window as unknown as { __lcp: number }).__lcp, load: nav.loadEventEnd };
    });
    const rows = [...sizes].map(([id, bytes]) => ({ url: urls.get(id) ?? id, kb: bytes / 1024 }));
    return {
      requests: rows.length,
      transferKB: Math.round(rows.reduce((a, r) => a + r.kb, 0)),
      lcpMs: Math.round(t.lcp),
      loadMs: Math.round(t.load),
      biggest: rows
        .sort((a, b) => b.kb - a.kb)
        .slice(0, 3)
        .map((r) => ({ url: r.url.replace(origin, ""), kb: Math.round(r.kb) })),
    };
  } finally {
    await context.close();
  }
}

export interface LinkReport {
  broken: string[];
  external: string[];
}

/** Every a[href] of a built page. In-page (#id) and relative or site-absolute links must resolve in the folder. */
export function checkLinks(root: string, file: string): LinkReport {
  const html = readFileSync(join(root, file), "utf8");
  const broken: string[] = [];
  const external: string[] = [];
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!));
  for (const m of html.matchAll(/<a\s[^>]*?href="([^"]*)"/g)) {
    const href = m[1]!;
    if (/^(https?:)?\/\//.test(href)) {
      external.push(href);
      continue;
    }
    if (/^(mailto|tel|javascript):/.test(href)) continue;
    if (href.startsWith("#")) {
      if (href.length > 1 && !ids.has(href.slice(1))) broken.push(href);
      continue;
    }
    const [pathPart = ""] = href.split(/[?#]/);
    let target: string;
    if (pathPart.startsWith(BASE)) target = pathPart.slice(BASE.length);
    else if (pathPart.startsWith("/")) {
      broken.push(href);
      continue;
    } else target = join(file.includes("/") ? file.slice(0, file.lastIndexOf("/")) : "", pathPart);
    const full = join(root, target);
    const ok = existsSync(full) && (target === "" || !target.endsWith("/") || existsSync(join(full, "index.html")));
    if (!ok && !existsSync(join(full, "index.html"))) broken.push(href);
  }
  return { broken, external: [...new Set(external)] };
}

export interface PreviewTags {
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogUrl: string;
  twitterCard: string;
}

export function previewTags(html: string): PreviewTags {
  const meta = (attr: "name" | "property", key: string): string => {
    for (const m of html.matchAll(/<meta\s[^>]*>/g)) {
      const tag = m[0];
      if (new RegExp(`${attr}="${key}"`).test(tag)) return /content="([^"]*)"/.exec(tag)?.[1] ?? "";
    }
    return "";
  };
  return {
    title: /<title>([^<]*)/.exec(html)?.[1]?.trim() ?? "",
    description: meta("name", "description"),
    ogTitle: meta("property", "og:title"),
    ogDescription: meta("property", "og:description"),
    ogImage: meta("property", "og:image"),
    ogUrl: meta("property", "og:url"),
    twitterCard: meta("name", "twitter:card"),
  };
}
