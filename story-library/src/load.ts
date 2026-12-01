import { REJECTIONS } from "./data/rejections.js";
import { STORIES } from "./data/index.js";
import { REVIEWS } from "./data/reviews.js";
import { selectStories } from "./select.js";
import type { LoadOptions, Story } from "./types.js";

/** The stories an app may show. A release build gets only reviewed stories. */
export function loadStories(options: LoadOptions): Story[] {
  return selectStories({ records: STORIES, reviews: REVIEWS, rejections: REJECTIONS }, options);
}
