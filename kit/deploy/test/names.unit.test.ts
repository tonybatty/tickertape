import { describe, expect, it } from "vitest";
import { cacheName, ownsCache, settingsKey, validateAppNames } from "../src/names.js";

describe("names examples", () => {
  it("makes cache names and settings keys", () => {
    expect(cacheName("stories", "shell", "3f9a2c1")).toBe("stories-shell-3f9a2c1");
    expect(settingsKey("paper", "todos")).toBe("paper.todos");
  });

  it("validates app names", () => {
    expect(validateAppNames(["stories", "paper"]).ok).toBe(true);
    // The spec's example pair was ["story", "stories"]. "story" is not a prefix of "stories" (y, not i),
    // and the cache and key terminators make that pair safe, so the prefix rule uses a real prefix pair.
    expect(validateAppNames(["stor", "stories"]).ok).toBe(false);
    expect(validateAppNames(["story", "stories"]).ok).toBe(true);
    expect(validateAppNames(["Stories"]).ok).toBe(false);
    expect(validateAppNames(["my-app"]).ok).toBe(false);
  });

  it("a cache with no dash, or a longer name, is not owned", () => {
    expect(ownsCache("stories", "stories")).toBe(false);
    expect(ownsCache("stories", "storiesx-a")).toBe(false);
    expect(ownsCache("stories", "stories-a")).toBe(true);
  });
});
