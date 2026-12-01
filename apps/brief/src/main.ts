import type { Surface } from "@tickertape/web";
import { browserEnv, browserReducedMotion, browserStorage, canvasSurface, type SurfaceContainer } from "@tickertape/web/dom";
import { createApp, h } from "vue";
import { registerPaperWorker, RELEASE_BUILD, selectStories, siteHref, storiesAddress } from "./site.js";
import { loadPaperStories } from "./stories.js";
import { App } from "./ui/App.js";
import "./ui/machine.css";
import { browserFetcher, usePaper } from "./ui/usePaper.js";

// The browser glue: the canvas Surface, the clock, storage and the worker. Decisions live in usePaper and the kit.

let current: Surface | undefined;
// Why this wrapper exists: kit/web's canvasSurface sizes a Tile's canvas the first time that Tile is
// painted and never resizes it. The paper is sent in many chunks, so the first paint of a Tile holds only
// the rows decoded so far, and the rest of the paper was cut off (56 rows were shown on a laptop on
// 1 December 2026). When a Tile comes back taller, this clears the canvases and paints every Tile again.
// Remove it when canvasSurface resizes a canvas whose Tile grew.
let started: Parameters<Surface["begin"]>[0] | undefined;
const tiles = new Map<number, { tile: Parameters<Surface["paintTile"]>[1]; rows: number }>();
const surface: Surface = {
  begin: (info) => {
    started = info;
    tiles.clear();
    current?.begin(info);
  },
  paintTile: (index, tile, rows) => {
    const held = tiles.get(index);
    tiles.set(index, { tile, rows });
    if (held !== undefined && held.tile.height !== tile.height && current !== undefined && started !== undefined) {
      current.clear();
      current.begin(started);
      for (const [i, t] of [...tiles.entries()].sort((a, b) => a[0] - b[0])) current.paintTile(i, t.tile, t.rows);
      return;
    }
    current?.paintTile(index, tile, rows);
  },
  detach: () => current?.detach(),
  clear: () => {
    tiles.clear();
    current?.clear();
  },
  trim: (count) => {
    for (const index of [...tiles.keys()]) if (index >= count) tiles.delete(index);
    current?.trim(count);
  },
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
