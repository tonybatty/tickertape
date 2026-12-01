import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { render404 } from "../src/page-404.js";
import { siteBase } from "../src/paths.js";
import { formatVersion } from "../src/version.js";
import { addressesOf } from "./html.js";

const version = fc.record({
  commit: fc.stringMatching(/^[0-9a-f]{40}$/),
  date: fc
    .date({ min: new Date("2000-01-01T00:00:00Z"), max: new Date("2099-12-31T00:00:00Z"), noInvalidDate: true })
    .map((d) => d.toISOString().slice(0, 10)),
});

describe("404 page", () => {
  // Feature: deploy-workflow, Property 18: The 404 page and the placeholder stand alone
  it("Property 18: the 404 page has no relative address, no script, no stylesheet link, one link home and one version element", () => {
    fc.assert(
      fc.property(version, (v) => {
        const html = render404(v);
        for (const address of addressesOf(html)) expect(address.startsWith("/") || /^[a-z]+:/.test(address)).toBe(true);
        expect(/<script/i.test(html)).toBe(false);
        expect(/<link/i.test(html)).toBe(false);
        expect(html.split(`href="${siteBase()}"`)).toHaveLength(2);
        expect(html.match(/data-build-version/g)).toHaveLength(1);
        expect(html).toContain(formatVersion(v));
        expect(/\b(error|undefined|null)\b/i.test(html)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });
});
