/// <reference types="vite/client" />

declare module "virtual:stories" {
  import type { ShownStory } from "./story.js";
  const stories: ShownStory[];
  export default stories;
}

declare const __TICKERTAPE_VERSION__: string;
declare const __TICKERTAPE_RELEASE__: boolean;
