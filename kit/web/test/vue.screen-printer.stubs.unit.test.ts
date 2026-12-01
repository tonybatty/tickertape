import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h } from "vue";
import { describe, expect, test } from "vitest";
import { ScreenPrinter } from "../src/vue/index.js";

const printerWith = (rows: number[]) => ({
  tearPoints: () => rows.map((row) => ({ style: "tear" as const, row })),
  tearOffAt: () => true,
});

const html = (props: Record<string, unknown>) => renderToString(createSSRApp({ render: () => h(ScreenPrinter, props) }));

describe("the ScreenPrinter Control's stub buttons (Requirement 5.8)", () => {
  test("shows one button for each stub that can be torn off, with no null or undefined", async () => {
    const out = await html({ printer: printerWith([100, 300]), plainText: "Milk" });
    expect(out).toContain("Tear off stub 1 of 2");
    expect(out).toContain("Tear off stub 2 of 2");
    expect(out.match(/tt-tear-stub/g)).toHaveLength(2);
    expect(out).not.toContain("null");
    expect(out).not.toContain("undefined");
  });

  test("shows no stub button with no tear points or no printer", async () => {
    expect(await html({ printer: printerWith([]) })).not.toContain("tt-tear-stub");
    expect(await html({})).not.toContain("tt-tear-stub");
  });
});
