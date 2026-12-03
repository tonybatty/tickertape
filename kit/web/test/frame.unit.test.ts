import { describe, expect, test } from "vitest";
import { applyLook, lookFor } from "../src/dom/frame.js";
import { frameFixtureHtml } from "./frame-fixture.js";

// Feature: machine-frame. Properties 3 and 8.
describe("Property 3: the look follows the page's own state", () => {
  test("dark gives dark and anything else light, and applyLook sets data-look", () => {
    expect(lookFor(true)).toBe("dark");
    expect(lookFor(false)).toBe("light");
    const attrs: Record<string, string> = {};
    expect(applyLook({ setAttribute: (n, v) => void (attrs[n] = v) }, true)).toBe("dark");
    expect(attrs).toEqual({ "data-look": "dark" });
    applyLook({ setAttribute: (n, v) => void (attrs[n] = v) }, false);
    expect(attrs["data-look"]).toBe("light");
  });
});

describe("Property 8: header and footer markup", () => {
  test("the name links to the site, three links, only the current one carries aria-current, the footer holds the stamp", async () => {
    for (const current of ["site", "stories", "paper"] as const) {
      const html = await frameFixtureHtml("light", current);
      expect(html).toContain('<a class="tt-brand" href="/site/">Tickertape</a>');
      const links = [...html.matchAll(/<a class="tt-nav__link[^"]*" href="([^"]+)"( aria-current="page")?>([^<]+)<\/a>/g)];
      expect(links.map((m) => m[3])).toEqual(["Site", "Story dispenser", "Morning Paper"]);
      expect(links.filter((m) => m[2] !== undefined).map((m) => m[3])).toEqual([{ site: "Site", stories: "Story dispenser", paper: "Morning Paper" }[current]]);
      expect(html).toMatch(/<footer class="tt-footer"><p data-slot="build-stamp">Build 0123abc, 3 December 2026<\/p><\/footer>/);
    }
  });

  test("the switch's state word is hidden from the accessible name", async () => {
    const html = await frameFixtureHtml("dark");
    expect(html).toContain('<span class="tt-switch__state" aria-hidden="true">On</span>');
    expect(html).toContain('data-look="dark"');
  });
});
