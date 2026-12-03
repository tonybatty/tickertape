import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { PICTURES } from "../src/data/pictures.js";
import { captionOf } from "../src/pictures.js";

// Writes `story-library/pictures/LICENCE.md` from the picture records. Run: node --import ./kit/core/scripts/register.mjs story-library/scripts/picture-licence.ts
const lines = [
  "# Licence of the story pictures",
  "",
  "Every picture here is in the public domain: the artist died before 1956 and the picture first came out before 1931. Each file in this folder is a black line-dot copy (a line screen) of the original named below, made by `pnpm stories:pictures`. The originals are not kept in the repository.",
  "",
  "The facts come from `story-library/src/data/pictures.ts`. This file is written from them. Do not edit it by hand.",
  "",
];
for (const p of PICTURES) {
  lines.push(`## ${p.id}`, "", `- Caption: ${captionOf(p)}`, `- Artist: ${p.artist}, died ${p.artistDied}`);
  for (const o of p.alsoCredited ?? []) lines.push(`- Also credited: ${o.name}, died ${o.died}`);
  lines.push(`- First published: ${p.firstPublished}, ${p.publication}`, `- Source page: ${p.sourceUrl}`, `- File: ${p.fileUrl}`, `- Public domain: ${p.publicDomain}`, `- Tier: ${p.tier}`, "");
}
writeFileSync(resolve(import.meta.dirname, "../pictures/LICENCE.md"), lines.join("\n"));
