// Writes docs/images/story.json and story-58mm.png from the story receipt, for the judge pack.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs apps/stories/scripts/docs-story.ts
// The judge pack test checks the files against what `receiptParts` and `pnpm receipt:preview` give now. No network.
import { readFileSync, writeFileSync } from "node:fs";
import { countWords, loadStories } from "../../../story-library/src/index.js";
import { previewDocument } from "../../../kit/core/scripts/render-document.js";
import { CURRENT_VERSION } from "../../../kit/core/src/version.js";
import { receiptParts } from "../src/receipt/parts.js";

const story = loadStories({ release: false }).find((s) => s.id === "aesop-the-dog-and-the-shadow");
if (story === undefined) throw new Error("The story is not in the library.");
const json = `${JSON.stringify({ version: CURRENT_VERSION, parts: receiptParts({ ...story, words: countWords(story.text) }) }, null, 2)}\n`;
writeFileSync("docs/images/story.json", json);
const result = previewDocument(readFileSync("docs/images/story.json", "utf8"));
if (!result.ok) throw new Error(result.message);
const picture = result.pictures.find((p) => p.file === "receipt-58mm.png")!;
writeFileSync("docs/images/story-58mm.png", picture.png);
console.log("Wrote docs/images/story.json and docs/images/story-58mm.png.");
