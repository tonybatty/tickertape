import { existsSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

// Requirements 17.1, 17.2, 17.3, 17.4, 17.5, 17.6

const path = new URL("../docs/first-real-print.md", import.meta.url).pathname;

describe("the first-real-print checklist", () => {
  test("exists and is under 60 lines", () => {
    expect(existsSync(path)).toBe(true);
    expect(readFileSync(path, "utf8").split("\n").length).toBeLessThan(60);
  });

  test("holds the words the owner needs", () => {
    const text = readFileSync(path, "utf8");
    for (const word of ["576", "512", "Save print file", "drawer", "tickertape:printer", "Paper picker", "self-test"]) {
      expect(text, word).toContain(word);
    }
  });

  test("tells the owner the order to check a garbled print: width, driver, drawer bytes", () => {
    const text = readFileSync(path, "utf8");
    const width = text.indexOf("width", text.indexOf("garbage"));
    const driver = text.indexOf("driver", width);
    const drawer = text.indexOf("drawer", driver);
    expect(text).toContain("garbage");
    expect(width).toBeGreaterThan(-1);
    expect(driver).toBeGreaterThan(width);
    expect(drawer).toBeGreaterThan(driver);
  });

  test("has no em dash and no exclamation mark", () => {
    const text = readFileSync(path, "utf8");
    expect(text).not.toContain("\u2014");
    expect(text).not.toContain("\u2013");
    expect(text).not.toContain("!");
  });

  test("says the fake-device tests do not prove the MUNBYN ITPP047", () => {
    const text = readFileSync(path, "utf8").replace(/\s+/g, " ");
    expect(text).toMatch(/fake-device tests (do not|only) prove/i);
    expect(text).toMatch(/not the MUNBYN ITPP047/);
  });
});
