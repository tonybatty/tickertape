import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { siteAddress } from "../src/paths.js";
import { readSiteSetting } from "../src/site-setting.js";

const segment = fc.stringMatching(/^[a-z0-9-]{1,8}$/);
const goodBase = fc
  .array(segment, { maxLength: 3 })
  .map((parts) => (parts.length ? `/${parts.join("/")}/` : "/"));
const host = fc.stringMatching(/^[a-z][a-z0-9.-]{0,15}$/);
const goodOrigin = fc.oneof(fc.constant(""), host.map((h) => `https://${h}`));

const text = (base: string, origin: string): string => JSON.stringify({ base, origin });

describe("site setting", () => {
  // Feature: deploy-workflow, Property 5: A bad setting is refused
  it("Property 5: a valid setting is returned unchanged", () => {
    fc.assert(
      fc.property(goodBase, goodOrigin, (base, origin) => {
        const result = readSiteSetting(text(base, origin));
        expect(result).toEqual({ ok: true, value: { base, origin } });
      }),
      { numRuns: 100 },
    );
  });

  // Feature: deploy-workflow, Property 5: A bad setting is refused
  it("Property 5: a base that breaks a rule is refused and the field names base", () => {
    const breaks: Array<(b: string) => string> = [
      (b) => b.slice(1),
      (b) => b.slice(0, -1),
      (b) => b + "../",
      (b) => b + "/x/",
      (b) => b + "x?y/",
      (b) => b + "x#y/",
    ];
    fc.assert(
      fc.property(goodBase, fc.constantFrom(...breaks), goodOrigin, (base, brk, origin) => {
        const result = readSiteSetting(text(brk(base), origin));
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.field).toBe("base");
      }),
      { numRuns: 200 },
    );
  });

  // Feature: deploy-workflow, Property 5: A bad setting is refused
  it("Property 5: an origin that is not empty or https plus a host is refused and the field names origin", () => {
    const bad = fc.oneof(
      host.map((h) => `http://${h}`),
      host.map((h) => h),
      host.map((h) => `https://${h}/`),
      host.map((h) => `https://${h}/path`),
      host.map((h) => `https://${h}?x=1`),
      fc.constant("https://"),
    );
    fc.assert(
      fc.property(goodBase, bad, (base, origin) => {
        const result = readSiteSetting(text(base, origin));
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.field).toBe("origin");
      }),
      { numRuns: 100 },
    );
  });

  // Feature: deploy-workflow, Property 5: A bad setting is refused
  it("Property 5: siteAddress is null if and only if the origin is empty", () => {
    fc.assert(
      fc.property(goodBase, goodOrigin, (base, origin) => {
        const address = siteAddress({ base, origin });
        expect(address === null).toBe(origin === "");
        if (address !== null) expect(address).toBe(origin + base);
      }),
      { numRuns: 100 },
    );
  });
});
