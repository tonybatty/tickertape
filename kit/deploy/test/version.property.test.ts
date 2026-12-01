import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { formatVersion, parseVersion, readBuildVersion, stampPage, VERSION_TOKEN } from "../src/version.js";

const commit = fc.stringMatching(/^[0-9a-f]{40}$/);
const date = fc
  .date({ min: new Date("2000-01-01T00:00:00Z"), max: new Date("2099-12-31T00:00:00Z"), noInvalidDate: true })
  .map((d) => d.toISOString().slice(0, 10));
const now = () => new Date("2026-12-01T10:00:00Z");

describe("version", () => {
  // Feature: deploy-workflow, Property 6: The version text carries the commit and the date
  it("Property 6: the text holds the first seven characters and the date, and reads back", () => {
    fc.assert(
      fc.property(commit, date, (c, d) => {
        const read = readBuildVersion({ TICKERTAPE_COMMIT: c, TICKERTAPE_COMMIT_DATE: d }, now);
        expect(read.ok).toBe(true);
        if (!read.ok) return;
        const text = formatVersion(read.value);
        expect(text).toContain(c.slice(0, 7));
        expect(text).toBe(formatVersion(read.value));
        const parsed = parseVersion(text);
        expect(parsed).toEqual({ ok: true, value: { commit7: c.slice(0, 7), date: d } });
      }),
      { numRuns: 200 },
    );
  });

  // Feature: deploy-workflow, Property 6: The version text carries the commit and the date
  it("Property 6: a commit that is not 40 hex characters fails and names the variable", () => {
    fc.assert(
      fc.property(
        fc.string().filter((s) => s !== "" && !/^[0-9a-f]{40}$/.test(s)),
        date,
        (c, d) => {
          const read = readBuildVersion({ TICKERTAPE_COMMIT: c, TICKERTAPE_COMMIT_DATE: d }, now);
          expect(read.ok).toBe(false);
          if (!read.ok) expect(read.field).toBe("TICKERTAPE_COMMIT");
        },
      ),
      { numRuns: 100 },
    );
  });

  // Feature: deploy-workflow, Property 6: The version text carries the commit and the date
  it("Property 6: a date that does not exist fails and names the variable", () => {
    const badDate = fc.oneof(
      fc.constantFrom("2026-02-30", "2026-13-01", "2026-00-10", "2025-02-29", "2026-04-31"),
      fc.string().filter((s) => !/^\d{4}-\d{2}-\d{2}$/.test(s)),
    );
    fc.assert(
      fc.property(commit, badDate, (c, d) => {
        const read = readBuildVersion({ TICKERTAPE_COMMIT: c, TICKERTAPE_COMMIT_DATE: d }, now);
        expect(read.ok).toBe(false);
        if (!read.ok) expect(read.field).toBe("TICKERTAPE_COMMIT_DATE");
      }),
      { numRuns: 100 },
    );
  });

  // Feature: deploy-workflow, Property 7: Every page is stamped
  it("Property 7: stampPage leaves no token, shows the text, and changes nothing else", () => {
    const piece = fc.string().filter((s) => !s.includes("%"));
    fc.assert(
      fc.property(fc.array(piece, { minLength: 2, maxLength: 5 }), commit, date, (pieces, c, d) => {
        const html = pieces.join(VERSION_TOKEN);
        const stamped = stampPage(html, { commit: c, date: d });
        expect(stamped.ok).toBe(true);
        if (!stamped.ok) return;
        expect(stamped.value.includes(VERSION_TOKEN)).toBe(false);
        expect(stamped.value).toBe(pieces.join(formatVersion({ commit: c, date: d })));
      }),
      { numRuns: 100 },
    );
  });

  // Feature: deploy-workflow, Property 7: Every page is stamped
  it("Property 7: stampPage fails for a page with no token", () => {
    fc.assert(
      fc.property(fc.string().filter((s) => !s.includes(VERSION_TOKEN)), commit, date, (html, c, d) => {
        expect(stampPage(html, { commit: c, date: d }).ok).toBe(false);
      }),
      { numRuns: 100 },
    );
  });
});
