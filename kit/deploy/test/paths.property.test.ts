import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { APP_NAMES } from "../src/names.js";
import { appBase, siteBase, withBase } from "../src/paths.js";

const segment = fc.stringMatching(/^[a-z0-9-]{1,8}$/);
const setting = fc
  .array(segment, { maxLength: 3 })
  .map((parts) => ({ base: parts.length ? `/${parts.join("/")}/` : "/", origin: "" }));
const app = fc.constantFrom(...APP_NAMES);
const relPath = fc.array(segment, { minLength: 1, maxLength: 4 }).map((parts) => parts.join("/"));

describe("paths", () => {
  // Feature: deploy-workflow, Property 4: The address is made in one place
  it("Property 4: the address is made in one place, bases nest under the site base and differ", () => {
    fc.assert(
      fc.property(setting, app, relPath, (s, a, path) => {
        const site = siteBase(s);
        const base = appBase(a, s);
        expect(base.startsWith(site)).toBe(true);
        expect(base.startsWith("/") && base.endsWith("/")).toBe(true);
        const bases = [site, ...APP_NAMES.map((n) => appBase(n, s))];
        expect(new Set(bases).size).toBe(bases.length);
        for (const x of APP_NAMES) {
          for (const y of APP_NAMES) {
            if (x !== y) expect(appBase(x, s).startsWith(appBase(y, s))).toBe(false);
          }
        }
        const joined = withBase(base, path);
        expect(joined.ok && joined.value.startsWith(base)).toBe(true);
      }),
      { numRuns: 200 },
    );
  });

  // Feature: deploy-workflow, Property 4: The address is made in one place
  it("Property 4: withBase refuses a path with a .. segment", () => {
    fc.assert(
      fc.property(setting, fc.array(segment, { maxLength: 2 }), fc.array(segment, { maxLength: 2 }), (s, before, after) => {
        const path = [...before, "..", ...after].join("/");
        expect(withBase(siteBase(s), path).ok).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: deploy-workflow, Property 4: The address is made in one place
  it("Property 4: the site base appears as a literal only where it is allowed", () => {
    const root = fileURLToPath(new URL("../../../", import.meta.url));
    const literal = "/tickertape" + "/";
    const skipDirs = new Set(["node_modules", "dist", "test", "out", ".worktrees"]);
    const hits: string[] = [];
    const walk = (dir: string): void => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        const info = statSync(full);
        if (info.isDirectory()) {
          if (!skipDirs.has(name)) walk(full);
        } else if (!name.endsWith(".md") && name !== "site.config.json" && /\.(ts|js|mjs|vue|html|json|css)$/.test(name)) {
          if (readFileSync(full, "utf8").includes(literal)) hits.push(relative(root, full));
        }
      }
    };
    for (const folder of ["kit", "apps", "site", "story-library"]) walk(join(root, folder));
    const allowed = new Set(["kit/deploy/src/paths.ts"]);
    expect(hits.filter((h) => !allowed.has(h))).toEqual([]);
  });
});
