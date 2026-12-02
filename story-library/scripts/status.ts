import { REJECTIONS } from "../src/data/rejections.js";
import { REVIEWS } from "../src/data/reviews.js";
import { STORIES } from "../src/data/index.js";
import { statusReport } from "../src/status.js";

process.stdout.write(statusReport({ records: STORIES, reviews: REVIEWS, rejections: REJECTIONS }));
process.exitCode = 0;
