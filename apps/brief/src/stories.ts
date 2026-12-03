import { cleanForPrint, loadStories, type Story } from "@tickertape/story-library";

// The only file that imports the story library. It never imports @tickertape/deploy: the page passes
// in `selectStories` from site.ts.

export type { Story };
export type StorySelector = (load: (options: { release: boolean }) => Story[]) => Story[];

// The paper prints the cleaned text. The stored text is not changed.
export const loadPaperStories = (select: StorySelector): Story[] => select(loadStories).map((s) => ({ ...s, text: cleanForPrint(s.text) }));
