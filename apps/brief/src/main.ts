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
  reveal: (rows) => current?.reveal?.(rows),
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

// On a phone the Print paper bar is fixed to the foot. A field that gets focus under it is scrolled clear of it
// (print-controls spec, Requirement 3.4). Chromium does not scroll a field that is already in the window, even under a fixed bar.
document.addEventListener("focusin", (event) => {
  const field = event.target;
  const bar = document.querySelector('[data-testid="print-bar"]');
  if (!(field instanceof HTMLElement) || bar === null || getComputedStyle(bar).position !== "fixed" || bar.contains(field)) return;
  const under = field.getBoundingClientRect().bottom + 16 - bar.getBoundingClientRect().top;
  if (under > 0) window.scrollBy({ top: under });
});

// Print now: a scheduled link with print=now prints the paper once, with no click (print-now spec). The flag is at module level.
const printNowOnce = createPrintNow();
void printNowOnce({ address: window.location, history: window.history, run: () => paper.printNow() });

void registerPaperWorker(navigator as never);
