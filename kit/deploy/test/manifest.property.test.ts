import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { manifestFor, type ManifestIcon, type ManifestOptions } from "../src/manifest.js";
import { APP_NAMES } from "../src/names.js";
import { appBase } from "../src/paths.js";

const app = fc.constantFrom(...APP_NAMES);
const file = fc.stringMatching(/^[a-z0-9-]{1,8}\.png$/);

const icon = (base: string, name: string, size: number): ManifestIcon => ({
  src: `${base}${name}`,
  sizes: `${size}x${size}`,
  type: "image/png",
});

const options = (icons: ManifestIcon[]): ManifestOptions => ({
  name: "Test app",
  shortName: "Test",
  themeColor: "#112233",
  backgroundColor: "#ffffff",
  icons,
});

describe("manifest", () => {
  // Feature: deploy-workflow, Property 14: A manifest is scoped to its app
  it("Property 14: id, start_url and scope are the app's base", () => {
    fc.assert(
      fc.property(app, file, file, fc.array(file, { maxLength: 3 }), (name, a, b, extra) => {
        const base = appBase(name);
        const icons = [icon(base, a, 192), icon(base, b, 512), ...extra.map((e) => icon(base, e, 96))];
        const result = manifestFor(name, options(icons));
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.value.id).toBe(base);
        expect(result.value.start_url).toBe(base);
        expect(result.value.scope).toBe(base);
        expect(result.value.display).toBe("standalone");
      }),
      { numRuns: 100 },
    );
  });

  // Feature: deploy-workflow, Property 14: A manifest is scoped to its app
  it("Property 14: a missing size or an icon outside the base fails and says which", () => {
    fc.assert(
      fc.property(app, file, file, (name, a, b) => {
        const base = appBase(name);
        const no512 = manifestFor(name, options([icon(base, a, 192)]));
        expect(no512.ok).toBe(false);
        if (!no512.ok) expect(no512.message).toContain("512");
        const no192 = manifestFor(name, options([icon(base, b, 512)]));
        expect(no192.ok).toBe(false);
        if (!no192.ok) expect(no192.message).toContain("192");
        const outside = manifestFor(name, options([icon(base, a, 192), icon("/elsewhere/", b, 512)]));
        expect(outside.ok).toBe(false);
        if (!outside.ok) expect(outside.message).toContain(`/elsewhere/${b}`);
      }),
      { numRuns: 100 },
    );
  });
});
