// Draws the story receipt of a story with a picture and one without, at 58 mm and 80 mm, for the record.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs apps/stories/scripts/picture-shots.ts [outDir]
// outDir defaults to records/images/night2/job5/. No network.
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { loadStories } from "../../../story-library/src/index.js";
import { storyPicture } from "../../../story-library/scripts/picture-assets.js";
import { previewDocument } from "../../../kit/core/scripts/render-document.js";
import { receiptParts } from "../src/receipt/parts.js";

const out = resolve(process.argv[2] ?? "records/images/night2/job5");
mkdirSync(out, { recursive: true });

const shots = [
  { id: "aesop-the-dog-and-the-shadow", name: "with-picture" },
  { id: "aesop-the-lamp", name: "with-picture-lamp" },
  { id: "saki-the-open-window", name: "without-picture" },
];
for (const shot of shots) {
  const story = loadStories({ release: false }).find((s) => s.id === shot.id)!;
  for (const [mm, width, columns] of [[58, 384, 32], [80, 576, 48]] as const) {
    const picture = storyPicture(shot.id);
    const parts = receiptParts({ ...story, words: story.text.split(/\s+/).length, ...(picture === undefined ? {} : { picture }) }, { width, columns });
    const result = previewDocument(JSON.stringify({ version: "1", parts }));
    if (!result.ok) throw new Error(result.message);
    const wanted = result.pictures.find((p) => p.file === `receipt-${mm}mm.png`)!;
    writeFileSync(join(out, `story-${shot.name}-${mm}mm.png`), wanted.png);
  }
}
console.log("Wrote the pictures to the output folder.");
