import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const RECORD = new URL("../../../docs/research/morning-paper-feeds.md", import.meta.url);

describe("the feed check record", () => {
  it("exists and ends in a verdict with a reason", () => {
    expect(existsSync(RECORD)).toBe(true);
    const text = readFileSync(RECORD, "utf8");
    expect(text).toContain("access-control-allow-origin");
    expect(text).toContain("CC BY-SA 4.0");
    const verdict = text.split("\n").find((line) => line.startsWith("Verdict:"));
    expect(verdict).toBeDefined();
    const m = /^Verdict: (usable|not usable)\b(.*)$/.exec(verdict!);
    expect(m).not.toBeNull();
    expect(m![2]!.trim().length).toBeGreaterThan(10);
    if (m![1] === "not usable") expect(existsSync(new URL("../src/receipt/news.ts", import.meta.url))).toBe(false);
  });
});
