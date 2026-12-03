import { appBase } from "@tickertape/deploy";
import { cleanForPrint, countWords, loadStories } from "@tickertape/story-library";
import { afterEach, describe, expect, it, vi } from "vitest";
import { timerClock } from "../src/clock.js";
import { storiesConfig } from "../vite/plugin.js";
import { renderStoriesModule } from "../vite/stories-module.js";
import { storyLibraryRelease } from "../../../story-library/scripts/release-plugin.js";

// Validates: Requirements 1.3, 1.5, 1.8, 1.9
const parse = (module: string): Array<{ text: string; words: number }> =>
  JSON.parse(module.replace(/^export default /, "").replace(/;$/, ""));

describe("the Vite plugin and config", () => {
  afterEach(() => vi.useRealTimers());

  it("renders the stories module", () => {
    expect(renderStoriesModule([])).toBe("export default [];");
    const stories = loadStories({ release: false }).slice(0, 3);
    const back = parse(renderStoriesModule(stories));
    expect(back).toHaveLength(3);
    back.forEach((story, i) => {
      expect(story.words).toBe(countWords(stories[i]!.text));
      expect(story.text).toBe(cleanForPrint(stories[i]!.text));
    });
  });

  it("cleans the printed text and counts the words of the stored text (fix-clean-print-text)", () => {
    const hearn = loadStories({ release: false }).find((s) => s.id === "hearn-mujina")!;
    expect(hearn.text).toMatch(/_|\[\d\]/);
    const [back] = parse(renderStoriesModule([hearn]));
    expect(back!.text).not.toMatch(/_|\[\d\]/);
    expect(back!.words).toBe(countWords(hearn.text));
  });

  it("lists the story library release plugin, for a local and a release build", () => {
    for (const env of [{}, { TICKERTAPE_RELEASE: "1" }]) {
      const plugins = (storiesConfig({ env }).plugins ?? []) as Array<{ name: string }>;
      expect(plugins.map((p) => p.name)).toContain(storyLibraryRelease().name);
    }
  });

  it("takes the base and the defines from viteSettings", () => {
    const local = storiesConfig({ env: {} });
    expect(local.base).toBe(appBase("stories"));
    expect(local.define).toHaveProperty("__TICKERTAPE_VERSION__");
    expect(local.define).toMatchObject({ __TICKERTAPE_RELEASE__: false });
    expect(storiesConfig({ env: { TICKERTAPE_RELEASE: "1" } }).define).toMatchObject({ __TICKERTAPE_RELEASE__: true });
  });

  it("stops at a bad commit variable and names it", () => {
    expect(() => storiesConfig({ env: { TICKERTAPE_COMMIT: "nothex" } })).toThrow(/TICKERTAPE_COMMIT/);
  });

  it("waits with a timer", async () => {
    vi.useFakeTimers();
    let done = false;
    void timerClock.sleep(100).then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(99);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toBe(true);
  });
});
