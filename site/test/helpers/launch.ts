import type { Browser } from "playwright";

export const BROWSER_MISSING_MESSAGE =
  "Chromium for Playwright is not installed, so the site test cannot open the page. 1. Run: pnpm --filter @tickertape/site exec playwright install chromium 2. Run pnpm test again.";

/** True only for the error Playwright gives when the browser file is not there. Any other fault is not hidden behind it. */
export function isMissingBrowser(error: unknown): boolean {
  const text = error instanceof Error ? error.message : String(error);
  return text.includes("Executable doesn't exist") || text.includes("playwright install");
}

export async function launchOrExplain(launch: () => Promise<Browser>): Promise<Browser> {
  try {
    return await launch();
  } catch (error) {
    throw isMissingBrowser(error) ? new Error(BROWSER_MISSING_MESSAGE) : error;
  }
}
