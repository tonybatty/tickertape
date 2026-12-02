import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { BrowserContext } from "playwright";

// The Morning Paper's weather and news, answered from the committed test fixtures. Nothing else leaves 127.0.0.1.

const fixture = (name: string): string => readFileSync(fileURLToPath(new URL(`../../../apps/brief/test/fixtures/${name}`, import.meta.url)), "utf8");
const WEATHER = JSON.parse(fixture("open-meteo-london-2026-12-01.json")) as { daily: Record<string, unknown> };
const NEWS = fixture("wikipedia-featured-2026-12-01.json");

/** Fulfil the two feeds from fixtures, abort every other off-host request and record it. Returns the list of aborted URLs. */
export async function routeFakes(context: BrowserContext): Promise<string[]> {
  const blocked: string[] = [];
  await context.route("**/*", async (route) => {
    const request = route.request().url();
    const parsed = new URL(request);
    const cors = { "access-control-allow-origin": "*" };
    if (parsed.hostname === "127.0.0.1" || request.startsWith("data:") || request.startsWith("blob:")) return route.continue();
    if (request.startsWith("https://api.open-meteo.com/v1/forecast")) {
      const date = parsed.searchParams.get("start_date") ?? "";
      const body = JSON.stringify({ ...WEATHER, daily: { ...WEATHER.daily, time: [date] } });
      return route.fulfill({ status: 200, contentType: "application/json", headers: cors, body });
    }
    if (request.startsWith("https://api.wikimedia.org/feed/v1/")) {
      return route.fulfill({ status: 200, contentType: "application/json", headers: cors, body: NEWS });
    }
    blocked.push(request);
    return route.abort();
  });
  return blocked;
}
