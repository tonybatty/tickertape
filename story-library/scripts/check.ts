import { createHash } from "node:crypto";
import { bodyFont } from "@tickertape/core";
import { checkLibrary, checkReport } from "../src/check.js";
import { STORIES } from "../src/data/index.js";
import { REJECTIONS } from "../src/data/rejections.js";
import { PICTURES } from "../src/data/pictures.js";
import { REVIEWS } from "../src/data/reviews.js";
import { checkPictures } from "../src/pictures.js";

const result = checkLibrary({ records: STORIES, reviews: REVIEWS, rejections: REJECTIONS }, {
  release: process.argv.includes("--release"),
  font: bodyFont.characters,
  sha256: (text) => createHash("sha256").update(text, "utf8").digest("hex"),
});
process.stdout.write(checkReport(result));
process.exitCode = result.exitCode;

// Pictures: a picture that fails the rule leaves its story with none. That is a notice. A mistake in the list is a problem.
const pictures = checkPictures(PICTURES, new Set(STORIES.map((s) => s.id)));
for (const failed of pictures.failed) process.stdout.write(`No picture for ${failed.id}: ${failed.problems.join(", ")}\n`);
for (const problem of pictures.problems) process.stdout.write(`${problem}\n`);
if (pictures.problems.length > 0) process.exitCode = 1;
