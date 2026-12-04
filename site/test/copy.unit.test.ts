import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { BROWSER_LINE, REPO_STEPS, REPO_URL, SITE_TEXT, paperLineFor } from "../src/copy";

// Feature: site, copy examples. Validates: Requirements 2.2, 7.2, 9.2 to 9.5
describe("copy", () => {
  test("the browser line is the roadmap's", () => {
    expect(BROWSER_LINE).toBe(
      "Both apps work with no printer, on a screen printer. Chrome, Edge and Opera on a computer or an Android phone can print over USB, but Safari and Firefox cannot.",
    );
  });

  test("says what each app starts with (fix-defaults-said)", () => {
    expect(SITE_TEXT.storiesLine).toContain("Dark tales");
    expect(SITE_TEXT.storiesLine).toMatch(/starts with Dark tales on/);
    expect(SITE_TEXT.paperLineTemplate).toMatch(/starts with the Daily Haunt look on/);
    const readme = readFileSync(new URL("../../README.md", import.meta.url), "utf8");
    expect(readme).toMatch(/starts with Dark tales on/);
    expect(readme).toMatch(/starts with the Daily Haunt on/);
  });

  test("five steps in order, with the browser install before the tests, and the repository address", () => {
    expect(REPO_URL).toBe("https://github.com/tonybatty/tickertape");
    expect(REPO_STEPS.map((step) => step.text).slice(0, 4)).toEqual([`git clone ${REPO_URL}`, "pnpm install", "pnpm browsers", "pnpm test"]);
    expect(REPO_STEPS.map((step) => step.kind)).toEqual(["command", "command", "command", "command", "prose"]);
  });

  test("SITE_TEXT has every key of the design", () => {
    expect(Object.keys(SITE_TEXT).sort()).toEqual(
      [
        "sentence", "storiesName", "storiesLine", "storiesLink", "paperName", "paperLineTemplate", "paperLink",
        "helloCaption", "useTitle", "useIntro", "footerRepo", "footerLicence", "drawFailed",
        "dateEdition", "dateFallback", "datePrice", "leadBody",
      ].sort(),
    );
  });

  test("the Morning Paper line for fixed id lists", () => {
    expect(paperLineFor(["weather", "news", "sudoku"])).toEqual({ ok: true, text: "A small paper to print each morning, with the weather, gentle news and a sudoku. You can switch off any part. It starts with the Daily Haunt look on." });
    expect(paperLineFor(["riddle"])).toEqual({ ok: true, text: "A small paper to print each morning, with a riddle. You can switch off any part. It starts with the Daily Haunt look on." });
  });
});
