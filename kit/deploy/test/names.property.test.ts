import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { APP_NAMES, cacheName, clearOwnData, ownsCache, ownsKey, settingsKey, validateAppNames } from "../src/names.js";
import { FakeCacheStorage, FakeStorage } from "./fakes/index.js";

const appName = fc.constantFrom(...APP_NAMES);
const word = fc.stringMatching(/^[a-z0-9]{1,6}$/);

describe("names", () => {
  // Feature: deploy-workflow, Property 8: Ownership never overlaps
  it("Property 8: no string is owned by two different apps", () => {
    fc.assert(
      fc.property(appName, appName, fc.string(), (a, b, s) => {
        fc.pre(a !== b);
        expect(ownsCache(a, s) && ownsCache(b, s)).toBe(false);
        expect(ownsKey(a, s) && ownsKey(b, s)).toBe(false);
      }),
      { numRuns: 200 },
    );
  });

  // Feature: deploy-workflow, Property 8: Ownership never overlaps
  it("Property 8: a made name is owned by its maker and by no other app", () => {
    fc.assert(
      fc.property(appName, word, word, (a, kind, tail) => {
        const cache = cacheName(a, kind, tail);
        const key = settingsKey(a, kind);
        for (const other of APP_NAMES) {
          expect(ownsCache(other, cache)).toBe(other === a);
          expect(ownsKey(other, key)).toBe(other === a);
        }
      }),
      { numRuns: 100 },
    );
  });

  // Feature: deploy-workflow, Property 8: Ownership never overlaps
  it("Property 8: validateAppNames fails for a prefix pair or a bad character", () => {
    const base = fc.stringMatching(/^[a-z]{1,6}$/);
    fc.assert(
      fc.property(base, fc.stringMatching(/^[a-z]{1,4}$/), (a, extra) => {
        expect(validateAppNames([a, a + extra]).ok).toBe(false);
      }),
      { numRuns: 100 },
    );
    fc.assert(
      fc.property(base, fc.constantFrom("-", ".", "A", "1", " ", "_"), (a, bad) => {
        expect(validateAppNames([a + bad]).ok).toBe(false);
      }),
      { numRuns: 100 },
    );
    expect(validateAppNames(APP_NAMES).ok).toBe(true);
  });

  // Feature: deploy-workflow, Property 9: Each app clears only its own
  it("Property 9: clearing removes exactly the app's own caches and keys, and touches nothing else", async () => {
    const cacheNames = fc.oneof(
      appName.chain((a) => word.map((w) => `${a}-shell-${w}`)),
      fc.constantFrom("stories", "storiesx-a", "Stories-a", "paper", "papers-x", "random", "other-shell-1"),
      word,
    );
    const keyNames = fc.oneof(
      appName.chain((a) => word.map((w) => `${a}.${w}`)),
      fc.constantFrom("stories", "storiesx.a", "Stories.a", "paper", "papers.x", "theme"),
      word,
    );
    await fc.assert(
      fc.asyncProperty(
        appName,
        fc.uniqueArray(cacheNames, { maxLength: 12 }),
        fc.uniqueArray(keyNames, { maxLength: 12 }),
        async (a, caches, keys) => {
          const cs = new FakeCacheStorage(caches);
          const st = new FakeStorage(keys);
          await clearOwnData(a, { caches: cs, storage: st });
          expect(cs.names()).toEqual(caches.filter((n) => !ownsCache(a, n)));
          expect(st.keys()).toEqual(keys.filter((k) => !ownsKey(a, k)));
          for (const entry of cs.log) {
            if (entry.startsWith("delete:")) expect(ownsCache(a, entry.slice(7))).toBe(true);
          }
          for (const entry of st.log) {
            expect(ownsKey(a, entry.replace(/^remove:/, ""))).toBe(true);
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
