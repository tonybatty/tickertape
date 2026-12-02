import { describe, expect, test } from "vitest";
import { BROWSER_LINE } from "../src/copy";

// Feature: site, Property 9: The browser line names the right browsers
// Validates: Requirements 9.2, 9.3, 9.4, 9.5
const count = (text: string, word: string): number => text.split(word).length - 1;

describe("Property 9: the browser line names the right browsers", () => {
  test("each browser appears once", () => {
    for (const name of ["Chrome", "Edge", "Opera", "Safari", "Firefox"]) expect(count(BROWSER_LINE, name), name).toBe(1);
  });

  test("it says computer, Android and no printer", () => {
    for (const phrase of ["computer", "Android", "no printer"]) expect(BROWSER_LINE).toContain(phrase);
  });

  test("Chrome, Edge and Opera come before but, Safari and Firefox after", () => {
    const but = BROWSER_LINE.indexOf(" but ");
    expect(but).toBeGreaterThan(0);
    for (const name of ["Chrome", "Edge", "Opera"]) expect(BROWSER_LINE.indexOf(name)).toBeLessThan(but);
    for (const name of ["Safari", "Firefox"]) expect(BROWSER_LINE.indexOf(name)).toBeGreaterThan(but);
  });

  test("it ends with cannot. and is two sentences", () => {
    expect(BROWSER_LINE.endsWith("cannot.")).toBe(true);
    expect(BROWSER_LINE.split(/(?<=\.)\s+/)).toHaveLength(2);
  });
});
