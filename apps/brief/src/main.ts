import { createPrintNow, type Surface } from "@tickertape/web";
import { applyLook, browserEnv, browserReducedMotion, browserStorage, canvasSurface, type SurfaceContainer } from "@tickertape/web/dom";
import { createApp, h, watch } from "vue";
import { registerPaperWorker, RELEASE_BUILD, selectStories, siteHref, storiesAddress } from "./site.js";
import { loadPaperStories } from "./stories.js";
import { App } from "./ui/App.js";
import { TEXT } from "./ui/text.js";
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

/** The Frame the paper moves inside. On a phone it does not scroll, so these calls change nothing there. */
const frame = (): HTMLElement | null => document.querySelector<HTMLElement>(".machine-paper");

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

// The look follows the Daily Haunt: dark while it is on, light otherwise. It does not change what the app opens with.
watch(
  paper.haunt,
  (on) => {
    applyLook(document.documentElement, on);
    const title = document.querySelector("[data-page-title]");
    if (title !== null) title.textContent = on ? TEXT.hauntPageTitle : TEXT.pageTitle;
  },
  { immediate: true },
);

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

// Print now: a scheduled link with print=now prints the paper once, with no click (print-now spec). The flag is at module level.
const printNowOnce = createPrintNow();
void printNowOnce({ address: window.location, history: window.history, run: () => paper.printNow() });

// While the window shows, the frame stays still at its top. When the cut is over and the press is back in its layout,
// the Frame comes to rest at the top, where the name plate is (Requirement 2.3).
watch(paper.printing.windowing, (on) => {
  if (on) frame()?.scrollTo({ top: 0, behavior: "auto" });
});
watch(
  () => paper.slip.value === "done" && !paper.printing.windowing.value,
  (rest) => {
    if (rest) frame()?.scrollTo({ top: 0, behavior: browserReducedMotion() ? "auto" : "smooth" });
  },
);

void registerPaperWorker(navigator as never);
