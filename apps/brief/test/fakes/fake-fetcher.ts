import type { Fetcher } from "../../src/receipt/data.js";

export type Outcome = { kind: "good"; json: unknown } | { kind: "bad-status" } | { kind: "throw" } | { kind: "hang" } | { kind: "bad-json" };

/** A Fetcher that answers each call with the next outcome (the last one repeats) and records the URLs. */
export function fakeFetcher(outcomes: readonly Outcome[] | ((url: string) => Outcome)): Fetcher & { urls: string[] } {
  const urls: string[] = [];
  let i = 0;
  const fetcher = (async (url: string, init: { signal: AbortSignal }) => {
    urls.push(url);
    const outcome = typeof outcomes === "function" ? outcomes(url) : (outcomes[Math.min(i++, outcomes.length - 1)] ?? { kind: "throw" });
    switch (outcome.kind) {
      case "good":
        return { ok: true, json: async () => outcome.json };
      case "bad-status":
        return { ok: false, json: async () => ({}) };
      case "bad-json":
        return {
          ok: true,
          json: async () => {
            throw new SyntaxError("Unexpected token");
          },
        };
      case "throw":
        throw new TypeError("Failed to fetch");
      case "hang":
        return new Promise((_, reject) => init.signal.addEventListener("abort", () => reject(new Error("aborted"))));
    }
  }) as Fetcher & { urls: string[] };
  fetcher.urls = urls;
  return fetcher;
}
