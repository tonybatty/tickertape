import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { SCREEN_TEXT } from "../src/text.js";

const source = readFileSync(new URL("../src/vue/PrinterRow.ts", import.meta.url), "utf8");

// Spec calm-row (Requirements 2.2, 3.1, 3.3, 4.1). The measured parts are in site/scripts/panel-and-status-checks.ts.
describe("the calm row's words and controls", () => {
  test("the prompt is only 'Printed on screen.' and the old words are gone", () => {
    expect(SCREEN_TEXT.connectHint).toBe("Printed on screen.");
    expect(SCREEN_TEXT).not.toHaveProperty("printerLine");
    expect(SCREEN_TEXT).not.toHaveProperty("changeButton");
  });

  test("the settings button is named, has an aria-hidden gear, and controls a panel", () => {
    expect(SCREEN_TEXT.settingsButton).toBe("Printer settings");
    expect(source).toContain('"aria-label": t.settingsButton');
    expect(source).toContain('"aria-controls": PANEL_ID');
    expect(source).toContain('"aria-hidden": "true"');
    expect(source).toContain("Escape");
  });
});
