// Draws the story receipt of a story with a picture and one without, at 58 mm and 80 mm, for the record.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs apps/stories/scripts/supplement-shots.ts <outDir> [before-parts-module]
// outDir defaults to records/images/night2/job4c/. The optional module exports `receiptParts` of the old receipt, for the
// "before" pictures. No network.
import { PROFILE_58MM, PROFILE_80MM } from "@tickertape/core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { loadStories } from "../../../story-library/src/index.js";
import { storyPicture } from "../../../story-library/scripts/picture-assets.js";
import { buildReceipt } from "../src/receipt/index.js";
import { previewDocument } from "../../../kit/core/scripts/render-document.js";

const out = resolve(process.argv[2] ?? "records/images/night2/job4c");
const modulePath = process.argv[3] === "columns" ? undefined : process.argv[3];
const twoColumns = process.argv[3] === "columns"; // two columns at 80 mm (spec two-columns)
const { receiptParts } = (await import(modulePath === undefined ? "../src/receipt/parts.js" : resolve(modulePath))) as {
  receiptParts: (story: unknown, paper: { width: number; columns: number }) => unknown[];
};
const label = modulePath === undefined ? "after" : "before";
mkdirSync(out, { recursive: true });

const shots = [
  { id: "aesop-the-dog-and-the-shadow", name: "with-picture" },
  { id: "saki-the-open-window", name: "without-picture" },
  { id: "poe-shadow-a-parable", name: "dark-tale" },
];
for (const shot of shots) {
  const story = loadStories({ release: false }).find((s) => s.id === shot.id)!;
  for (const [mm, width, columns] of [[58, 384, 32], [80, 576, 48]] as const) {
    const picture = storyPicture(shot.id);
    const shown = { ...story, words: story.text.split(/\s+/).length, ...(picture === undefined ? {} : { picture }) };
    // The "after" pictures go through `buildReceipt`, so they show the margins it sets.
    const built = modulePath === undefined ? buildReceipt(shown as never, { ...(mm === 58 ? PROFILE_58MM : PROFILE_80MM).printer }, { twoColumns }) : null;
    if (built !== null && !built.ok) throw new Error(built.message);
    const parts = built !== null && built.ok ? (built.document as unknown as { parts: unknown[] }).parts : receiptParts(shown, { width, columns });
    const result = previewDocument(JSON.stringify({ version: "1", parts }));
    if (!result.ok) throw new Error(result.message);
    const wanted = result.pictures.find((p) => p.file === `receipt-${mm}mm.png`)!;
    writeFileSync(join(out, `story-${shot.name}-${mm}mm-${label}.png`), wanted.png);
  }
}
console.log("Wrote the pictures to the output folder.");
