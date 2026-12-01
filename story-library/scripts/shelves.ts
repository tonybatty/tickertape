import { REJECTIONS } from "../src/data/rejections.js";
import { REVIEWS } from "../src/data/reviews.js";
import { SLUR_LIST } from "../src/data/slurs.js";
import { STORIES } from "../src/data/index.js";
import { shelfReport } from "../src/shelves.js";

process.stdout.write(shelfReport({ records: STORIES, reviews: REVIEWS, rejections: REJECTIONS }, SLUR_LIST));
process.exitCode = 0;
