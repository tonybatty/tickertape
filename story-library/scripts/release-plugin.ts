import { STORIES } from "../src/data/index.js";
import { REJECTIONS } from "../src/data/rejections.js";
import { REVIEWS } from "../src/data/reviews.js";
import { selectStories, type SelectData } from "../src/select.js";
import { serialiseStory } from "../src/store.js";
import type { StoryRecord } from "../src/types.js";

// A Vite plugin, written as a plain object so this file imports nothing from `vite`. While an app is built for
// release, it swaps the text of every story that the release build would never return for "". Without it, the
// text of a story Tony has not read sits in the published files, where anyone can find it in the page source.

export interface ReleasePlugin {
  name: string;
  enforce: "pre";
  transform(code: string, id: string): string | null;
}

/** The ids of the stories the release build returns. */
export function releaseStoryIds(data: SelectData): string[] {
  return selectStories(data, { release: true }).map((story) => story.id);
}

/** The module for one story: the record as it is when kept, else the same record with `text` set to "". */
export function releaseModuleSource(record: StoryRecord, keep: ReadonlySet<string>): string {
  return serialiseStory(keep.has(record.id) ? record : { ...record, text: "" });
}

const STORY_FILE = /story-library\/src\/data\/stories\/([^/\\?]+)\.ts(?:\?.*)?$/;

export function storyLibraryRelease(options: { release?: boolean; data?: SelectData } = {}): ReleasePlugin {
  const release = options.release ?? process.env["TICKERTAPE_RELEASE"] === "1";
  const data: SelectData = options.data ?? { records: STORIES, reviews: REVIEWS, rejections: REJECTIONS };
  return {
    name: "story-library-release",
    enforce: "pre",
    transform(_code, id) {
      if (!release) return null;
      const match = STORY_FILE.exec(id.replace(/\\/g, "/"));
      if (match === null) return null;
      const record = data.records.find((r) => r.id === match[1]);
      if (record === undefined) return null;
      return releaseModuleSource(record, new Set(releaseStoryIds(data)));
    },
  };
}
