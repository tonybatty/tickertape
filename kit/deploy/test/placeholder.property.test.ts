import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { appLink, siteLink } from "../src/paths.js";
import { renderPlaceholder } from "../src/placeholder.js";
import { formatVersion } from "../src/version.js";
import { addressesOf } from "./html.js";

const version = fc.record({
  commit: fc.stringMatching(/^[0-9a-f]{40}$/),
  date: fc
    .date({ min: new Date("2000-01-01T00:00:00Z"), max: new Date("2099-12-31T00:00:00Z"), noInvalidDate: true })
    .map((d) => d.toISOString().slice(0, 10)),
});

describe("placeholder page", () => {
  // Feature: deploy-workflow, Property 18: The 404 page and the placeholder stand alone
  it("Property 18: each placeholder stands alone, says it is not built yet, and links as the design says", () => {
    fc.assert(
      fc.property(fc.constantFrom("site", "stories", "paper"), version, (name, v) => {
        const html = renderPlaceholder(name, v);
        for (const address of addressesOf(html)) expect(address.startsWith("/") || /^[a-z]+:/.test(address)).toBe(true);
        expect(/<script/i.test(html)).toBe(false);
        expect(/<link/i.test(html)).toBe(false);
        expect(html.match(/data-build-version/g)).toHaveLength(1);
        expect(html).toContain(formatVersion(v));
        expect(html).toContain("data-placeholder");
        expect(html).toContain("not built yet");
        expect(/\b(error|undefined|null)\b/i.test(html)).toBe(false);
        const links = addressesOf(html);
        if (name === "site") expect(links).toEqual([appLink("stories"), appLink("paper")]);
        else expect(links).toEqual([siteLink()]);
      }),
      { numRuns: 100 },
    );
  });
});
