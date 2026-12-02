import type { Browser, BrowserContext, BrowserContextOptions, Page } from "playwright";
import { preview } from "vite";
import { storiesConfig } from "../../vite/plugin.js";

export const MISSING_BROWSER = "Chromium is not installed. Run: pnpm exec playwright install chromium-headless-shell";

/** Serves a built folder on 127.0.0.1 with `vite preview`, at the app's own base. */
export async function startPreview(outDir: string): Promise<{ url: string; close(): Promise<void> }> {
  const server = await preview({
    configFile: false,
    logLevel: "silent",
    ...storiesConfig({ env: {}, outDir }),
    // cors off: `vite preview` otherwise sends `Vary: Origin`, and the worker's precached files would not match the
    // page's cross-origin-mode requests. GitHub Pages sends no such header.
    preview: { host: "127.0.0.1", port: 0, strictPort: false, open: false, cors: false },
  });
  const local = server.resolvedUrls?.local[0];
  if (local === undefined) throw new Error("The preview server gave no address.");
  return {
    url: new URL(server.config.base, local).href,
    close: () => new Promise<void>((resolve) => server.httpServer.close(() => resolve())),
  };
}

/** Launches headless Chromium. A missing browser file gives the one clear message and never a skip. */
export async function launchChromium(): Promise<Browser> {
  const { chromium } = await import("playwright");
  try {
    return await chromium.launch({ headless: true });
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    if (text.includes("Executable doesn't exist") || text.includes("playwright install")) throw new Error(MISSING_BROWSER);
    throw error;
  }
}

/** A fresh context that aborts and records every request to a host other than 127.0.0.1 (Requirement 17.4). */
export async function newGuardedContext(
  browser: Browser,
  options: BrowserContextOptions = {},
): Promise<{ context: BrowserContext; blocked: string[] }> {
  const context = await browser.newContext({ serviceWorkers: "block", ...options });
  const blocked: string[] = [];
  await context.route("**/*", async (route) => {
    const url = route.request().url();
    if (new URL(url).hostname === "127.0.0.1" || url.startsWith("data:") || url.startsWith("blob:")) return route.continue();
    blocked.push(url);
    return route.abort();
  });
  return { context, blocked };
}

/** The number of black dots on the canvases of the screen printer. */
export function blackPixels(page: Page): Promise<number> {
  return page.evaluate(() => {
    let count = 0;
    for (const canvas of Array.from(document.querySelectorAll<HTMLCanvasElement>('[data-testid="receipt"] [aria-hidden="true"] canvas'))) {
      const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 0; i < data.length; i += 4) if (data[i + 3]! > 0 && data[i]! < 128 && data[i + 1]! < 128 && data[i + 2]! < 128) count += 1;
    }
    return count;
  });
}

/** The hidden text copy of the receipt, with its lines joined by one space. */
export function receiptText(page: Page): Promise<string> {
  return page.evaluate(() => {
    const region = document.querySelector('[data-testid="receipt"] [role="region"]');
    return Array.from(region?.querySelectorAll("p") ?? [])
      .map((p) => p.textContent ?? "")
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  });
}

/** The title of the story on the receipt: the library story whose title the text copy holds. */
export function storyTitle(text: string, titles: readonly string[]): string | null {
  const flat = text.replace(/\s+/g, " ");
  return titles.find((title) => flat.includes(title.replace(/\s+/g, " "))) ?? null;
}
