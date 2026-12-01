import { REJECTIONS } from "../src/data/rejections.js";
import { REVIEWS } from "../src/data/reviews.js";
import { SLUR_LIST } from "../src/data/slurs.js";
import { STORIES } from "../src/data/index.js";
import { statusReport } from "../src/status.js";

process.stdout.write(statusReport({ records: STORIES, reviews: REVIEWS, rejections: REJECTIONS }, SLUR_LIST));
process.exitCode = 0;
