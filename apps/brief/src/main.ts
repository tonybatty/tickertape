import type { Surface } from "@tickertape/web";
import { browserEnv, browserReducedMotion, browserStorage, canvasSurface, type SurfaceContainer } from "@tickertape/web/dom";
import { createApp, h } from "vue";
import { registerPaperWorker, RELEASE_BUILD, selectStories, siteHref, storiesAddress } from "./site.js";
import { loadPaperStories } from "./stories.js";
import { App } from "./ui/App.js";
import "@tickertape/web/press.css";
import "@tickertape/web/newspaper.css";
import "./ui/machine.css";
import { browserFetcher, usePaper } from "./ui/usePaper.js";

// The browser glue: the canvas Surface, the clock, storage and the worker. Decisions live in usePaper and the kit.

let current: Surface | undefined;
const surface: Surface = {
  begin: (info) => current?.begin(info),
  paintTile: (index, tile, rows) => current?.paintTile(index, tile, rows),
  detach: () => current?.detach(),
  clear: () => current?.clear(),
  trim: (count) => current?.trim(count),
};

const stories = loadPaperStories(selectStories);

const paper = usePaper({
  storage: browserStorage(),
  surface: () => surface,
  clock: { sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) },
  env: browserEnv(),
  nowMs: () => Date.now(),
  release: RELEASE_BUILD,
  stories: () => stories,
  fetcher: browserFetcher,
  storiesAddress: storiesAddress(),
  reducedMotion: () => browserReducedMotion(),
  ...(typeof navigator !== "undefined" && navigator.geolocation !== undefined ? { geolocation: navigator.geolocation } : {}),
});

createApp({
  render: () =>
    h(App, {
      paper,
      siteHref: siteHref(),
      onSurface: (element: unknown) => {
        current = canvasSurface(element as SurfaceContainer);
        void paper.preview();
      },
    }),
}).mount("#app");

void registerPaperWorker(navigator as never);
