import { renderToString } from "@vue/server-renderer";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createSSRApp, h } from "vue";
import { describe, expect, it } from "vitest";
import { createStoriesApp, type StoriesAppOptions } from "../src/app.js";
import { FakeStorage } from "./helpers/fake-storage.js";
import { fixedLibrary } from "./helpers/stories.js";

// Validates: Requirements 7.5, 7.7, 9.2, 9.3, 12.1, 12.2, 12.3, 14.1
const source = (name: string): string => readFileSync(fileURLToPath(new URL(`../src/${name}`, import.meta.url)), "utf8");

const options = (over: Partial<StoriesAppOptions> = {}): StoriesAppOptions => ({
  stories: fixedLibrary(),
  storage: new FakeStorage(),
  random: () => 0.5,
  clock: { sleep: async () => undefined },
  env: {},
  reducedMotion: () => false,
  ...over,
});

const render = (over?: Partial<StoriesAppOptions>): Promise<string> =>
  renderToString(createSSRApp({ render: () => h(createStoriesApp(options(over))) }));

describe("the root component", () => {
  it("renders the Machine: Dock, ScreenPrinter, the status row and the empty line", async () => {
    const html = await render();
    expect(html.match(/class="tt-button shelf-button"/g)).toHaveLength(3);
    expect(html).toContain('data-testid="receipt"');
    expect(html).toContain("tt-screen-printer");
    // The printer settings are in plain view in the status row, not in a disclosure (printer-settings spec, Requirement 2.1).
    expect(html).not.toContain("<details");
    expect(html).not.toContain("Printer settings");
    expect(html).toContain("Printer: 58 mm paper, 384 dots");
    expect(html.indexOf('data-testid="printer-row"')).toBeLessThan(html.indexOf("tt-screen-printer"));
    expect(html).toContain("Pick how long you have. A story comes out of the slot.");
    expect(html).not.toContain("shelf-scene");
    expect(html).not.toContain("cover");
    expect(html).not.toContain("Print receipt");
    expect(html).toContain('data-testid="dock"');
    expect(html).toContain("Pick how long you have, and a story prints here.");
    expect(html).toContain('data-testid="print-story"');
  });

  it("shows Connect a printer from the first paint only where USB printing works (printer-settings spec, Requirement 1.1)", async () => {
    expect(await render({ env: { usb: {}, isSecureContext: true } })).toContain("Connect a printer");
    expect(await render({ env: {} })).not.toContain("Connect a printer");
  });

  it("shows the browser note when printing is not supported, and not otherwise", async () => {
    expect(await render({ env: {} })).toContain("tt-browser-note");
    expect(await render({ env: { usb: {}, isSecureContext: true } })).not.toContain("tt-browser-note");
  });

  it("reads the saved Dark_Switch", async () => {
    const storage = new FakeStorage();
    storage.setItem("stories.settings", '{"darkTales":false}');
    expect(await render({ storage })).toContain('aria-checked="false"');
  });

  it("wires the kit's calls in the source", () => {
    const app = source("app.ts");
    expect(app).toMatch(/reducedMotion: options\.reducedMotion/);
    expect(app).toMatch(/onSkip: \(\) => p\.finishFeed\(\)/);
    expect(app).toContain("printing.tearOff()");
    expect(app).not.toContain("settleTop");
    expect(app).not.toContain("scrollTo");
    expect(app).not.toContain("PrintButton");
    const main = source("main.ts");
    expect(main).toContain("browserReducedMotion");
    expect(main).toMatch(/if \(import\.meta\.env\.PROD\) void registerWorker\("stories"/);
  });
});
