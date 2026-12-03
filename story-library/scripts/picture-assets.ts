import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { decode } from "fast-png";
import { PICTURES } from "../src/data/pictures.js";
import { captionOf, pictureProblems, type PlateImage, type StoryPicture } from "../src/pictures.js";

const DIR = resolve(import.meta.dirname, "../pictures");

function plate(id: string, mm: 80 | 58): PlateImage | undefined {
  const file = resolve(DIR, `${id}.${mm}.png`);
  if (!existsSync(file)) return undefined;
  const bytes = readFileSync(file);
  const { width, height } = decode(bytes);
  return { data: bytes.toString("base64"), width, height, byteSize: bytes.length };
}

/** The picture of a story, from the committed plate files, or `undefined` when the story has none that may ship. */
export function storyPicture(id: string): StoryPicture | undefined {
  const record = PICTURES.find((p) => p.id === id);
  if (record === undefined || pictureProblems(record).length > 0) return undefined;
  const wide = plate(id, 80);
  const narrow = plate(id, 58);
  return wide === undefined || narrow === undefined ? undefined : { caption: captionOf(record), wide, narrow };
}
