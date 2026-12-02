import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Browser } from "playwright";

// Builds the app with Vite into a temporary folder, serves it with `vite preview` on 127.0.0.1, and
// launches headless Chromium. Both are closed by the caller with `stop()` and `browser.close()`.

export const MISSING_BROWSER = "Chromium for Playwright is not installed. Run: pnpm exec playwright install chromium, then run pnpm test again.";

const CONFIG = fileURLToPath(new URL("../../vite.config.ts", import.meta.url));

/** Builds into `outDir` with the app's own config. */
export async function buildApp(outDir: string, extra: Record<string, unknown> = {}): Promise<void> {
  const { build } = await import("vite");
  await build({ configFile: CONFIG, logLevel: "silent", build: { outDir, emptyOutDir: true }, ...extra });
}

export async function startApp(extra: Record<string, unknown> = {}): Promise<{ url: string; stop(): Promise<void> }> {
  const outDir = await mkdtemp(join(tmpdir(), "paper-e2e-"));
  try {
    await buildApp(outDir, extra);
    const { preview } = await import("vite");
    const server = await preview({
      configFile: CONFIG,
      logLevel: "silent",
      build: { outDir },
      preview: { host: "127.0.0.1", port: 0, strictPort: false, open: false },
      ...extra,
    });
    const local = server.resolvedUrls?.local[0];
    if (local === undefined) throw new Error("The preview server gave no address.");
    const base = server.config.base;
    const url = new URL(base, local).href;
    return {
      url,
      async stop() {
        await new Promise<void>((resolve) => server.httpServer.close(() => resolve()));
        await rm(outDir, { recursive: true, force: true });
      },
    };
  } catch (error) {
    await rm(outDir, { recursive: true, force: true });
    throw error;
  }
}

export type Launcher = () => Promise<Browser>;

/** Turns a missing browser into the one clear message. Any other error is passed on unchanged. */
export async function launchChromium(launch?: Launcher): Promise<Browser> {
  const run: Launcher =
    launch ??
    (async () => {
      const { chromium } = await import("playwright");
      return chromium.launch({ headless: true });
    });
  try {
    return await run();
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    if (text.includes("Executable doesn't exist") || text.includes("playwright install")) throw new Error(MISSING_BROWSER);
    throw error;
  }
}
