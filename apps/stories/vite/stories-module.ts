// Why relative paths and not package names in apps/stories/vite/: Vite bundles `vite.config.ts` and its imports before
// it runs them, and a workspace package that exports TypeScript source is left out of that bundle and cannot be loaded
// by Node. Relative files are bundled. The app's own code in `src/` imports by package name.
import { cleanForPrint, countWords } from "../../../story-library/src/index.js";
import type { Story } from "../../../story-library/src/index.js";
import type { StoryPicture } from "../../../story-library/src/pictures.js";

/**
 * The virtual module `virtual:stories`: exactly the stories of this build, each with its word count.
 * The count is worked out here, in Node, so the browser never imports the library's runtime code (Requirement 1.8).
 * The text is cleaned for print here too, for the same reason. The stored text and its word count do not change.
 */
export function renderStoriesModule(stories: readonly Story[], pictureOf: (id: string) => StoryPicture | undefined = () => undefined): string {
  const shown = stories.map((story) => {
    const picture = pictureOf(story.id);
    return { ...story, text: cleanForPrint(story.text), words: countWords(story.text), ...(picture === undefined ? {} : { picture }) };
  });
  return "export default " + JSON.stringify(shown) + ";";
}
