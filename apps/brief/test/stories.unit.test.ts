import { describe, expect, it } from "vitest";
import { loadPaperStories } from "../src/stories.js";

// Validates: fix-clean-print-text, expected behaviour 1 and 3.
describe("loadPaperStories", () => {
  it("gives the paper clean text and leaves the stored text alone", () => {
    let stored: { id: string; title: string; text: string }[] = [];
    const shown = loadPaperStories((load) => {
      stored = load({ release: false });
      return stored as ReturnType<typeof load>;
    });
    const raw = stored.find((s) => s.id === "hearn-mujina")!;
    const printed = shown.find((s) => s.id === "hearn-mujina")!;
    expect(raw.text).toMatch(/_|\[\d\]/);
    expect(printed.text).not.toMatch(/_|\[\d\]|--| {2}/);
    expect(printed.title).toBe(raw.title);
  });
});
