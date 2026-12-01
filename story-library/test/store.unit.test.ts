import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { REJECTIONS } from "../src/data/rejections.js";
import { REVIEWS } from "../src/data/reviews.js";
import { serialiseRejections, serialiseReviews, serialiseStory } from "../src/store.js";
import { fakeRecord } from "./fakes/records.js";

const dataFile = (name: string): string => readFileSync(new URL(`../src/data/${name}`, import.meta.url), "utf8");

describe("serialise examples", () => {
  it("writes an empty reviews file character for character", () => {
    expect(serialiseReviews([])).toBe(
      [
        "// Tony's reviews of the stories. Written by `pnpm stories:review <id>`, in this fixed format, sorted by id.",
        "// Do not edit by hand. A review is tied to the exact text and ghost line it was made for. If either changes, the review lapses.",
        "",
        'import type { Review } from "../types.js";',
        "",
        "export const REVIEWS: readonly Review[] = [];",
        "",
      ].join("\n"),
    );
  });

  it("writes an empty rejections file character for character", () => {
    expect(serialiseRejections([])).toBe(
      [
        "// Tony's rejections. Written by `pnpm stories:reject <id>`, in this fixed format, sorted by id.",
        "// A rejected story is kept, never deleted. To undo a rejection, remove its object from this list in git.",
        "",
        'import type { Rejection } from "../types.js";',
        "",
        "export const REJECTIONS: readonly Rejection[] = [];",
        "",
      ].join("\n"),
    );
  });

  it("writes one review in the fixed format", () => {
    expect(
      serialiseReviews([
        { id: "b", reviewer: "Tony", date: "2026-12-02", textHash: "ab", ghost: false, ghostReason: "No." },
      ]),
    ).toContain(
      [
        "export const REVIEWS: readonly Review[] = [",
        "  {",
        '    id: "b",',
        '    reviewer: "Tony",',
        '    date: "2026-12-02",',
        '    textHash: "ab",',
        "    ghost: false,",
        '    ghostReason: "No.",',
        "  },",
        "];",
        "",
      ].join("\n"),
    );
  });

  it("keeps the committed review and rejection files in canonical form", () => {
    expect(dataFile("reviews.ts")).toBe(serialiseReviews(REVIEWS));
    expect(dataFile("rejections.ts")).toBe(serialiseRejections(REJECTIONS));
  });

  it("writes strings with JSON.stringify, including quotes, curly apostrophes and non-ASCII letters", () => {
    const reason = 'He said "no", it\u2019s caf\u00e9';
    const text = serialiseRejections([{ id: "a", reviewer: "T\u00e9", date: "2026-12-02", reason }]);
    expect(text).toContain(`reason: ${JSON.stringify(reason)},`);
    expect(text).toContain(`reviewer: ${JSON.stringify("T\u00e9")},`);
  });
});

describe("serialiseStory", () => {
  it("writes a file that imports as the same record", async () => {
    const record = fakeRecord({ text: 'One "two" it\u2019s\n\nThree.' });
    const folder = mkdtempSync(join(tmpdir(), "story-library-"));
    const file = join(folder, "fake.ts");
    writeFileSync(file, serialiseStory(record));
    const module = (await import(/* @vite-ignore */ pathToFileURL(file).href)) as { RECORD: unknown };
    expect(module.RECORD).toEqual(record);
  });

  it("writes an empty text as an empty string", () => {
    expect(serialiseStory({ ...fakeRecord(), text: "" })).toContain('  text: "",\n');
  });

  it("writes the keys in the order of the type", () => {
    const text = serialiseStory(fakeRecord());
    const keys = ["id:", "title:", "author:", "translator:", "selection:", "order:", "ghost:", "ghostReason:", "text:", "textHash:", "unprintable:", "source:", "facts:"];
    const positions = keys.map((k) => text.indexOf(`\n  ${k}`));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });
});
