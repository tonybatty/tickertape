import { createHash } from "node:crypto";
import { bodyFont } from "@tickertape/core";
import { checkLibrary, checkReport } from "../src/check.js";
import { STORIES } from "../src/data/index.js";
import { REJECTIONS } from "../src/data/rejections.js";
import { REVIEWS } from "../src/data/reviews.js";
import { SLUR_LIST } from "../src/data/slurs.js";

const result = checkLibrary({ records: STORIES, reviews: REVIEWS, rejections: REJECTIONS }, SLUR_LIST, {
  release: process.argv.includes("--release"),
  font: bodyFont.characters,
  sha256: (text) => createHash("sha256").update(text, "utf8").digest("hex"),
});
process.stdout.write(checkReport(result));
process.exitCode = result.exitCode;
