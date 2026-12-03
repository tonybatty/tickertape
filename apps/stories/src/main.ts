import { registerWorker } from "@tickertape/deploy";
import { createPrintNow, shelfFromSearch, wantsPrintNow } from "@tickertape/web";
import { browserEnv, browserReducedMotion, browserStorage, canvasSurface, type SurfaceContainer } from "@tickertape/web/dom";
import stories from "virtual:stories";
import { createApp } from "vue";
import { createStoriesApp } from "./app.js";
import { timerClock } from "./clock.js";
import "@tickertape/web/press.css";
import "@tickertape/web/newspaper.css";
import "./style.css";

// The browser glue. Every decision is in a plain function. This file holds the real storage (localStorage, through
// browserStorage), the one call of Math.random, the DOM scrolling and the worker.

/** The bottom of the newest row of the slip, in pixels from the top of the receipt element. Set by the Surface at each paint. */
let newestRow = 0;

/** Keeps the newest row of the slip in view, a little above the fixed dock. The page layout does not change: only the scroll position follows the paper. */
function followPaper(): void {
  const receipt = receiptElement();
  if (receipt === null) return;
  const dock = document.querySelector('[data-testid="dock"]')?.getBoundingClientRect().height ?? 0;
  const edge = window.innerHeight - dock - 16;
  const y = receipt.getBoundingClientRect().top + newestRow;
  if (y > edge) window.scrollBy({ top: y - edge });
}

// Print now: a scheduled link with print=now prints one story with no click (print-now spec). The flag is at module level.
const printNowOnce = createPrintNow();
const printNow = wantsPrintNow(window.location.search)
  ? { shelf: shelfFromSearch(window.location.search), start: (run: () => Promise<unknown>) => printNowOnce({ address: window.location, history: window.history, run }) }
  : undefined;

const receiptElement = (): Element | null => document.querySelector('[data-testid="receipt"]');

createApp(
  createStoriesApp({
    stories,
    storage: browserStorage(),
    random: Math.random,
    clock: timerClock,
    env: browserEnv(),
    reducedMotion: () => browserReducedMotion(),
    makeSurface: (element) =>
      canvasSurface(element as SurfaceContainer, document, window.devicePixelRatio, (bottom) => {
        newestRow = bottom;
      }),
    scrollToEnd: followPaper,
    ...(printNow !== undefined ? { printNow } : {}),
    scrollTo: (top, behavior) => window.scrollTo({ top, behavior }),
    measure: () => ({ receiptTop: receiptElement()?.getBoundingClientRect().top ?? 0, scrollTop: window.scrollY }),
  }),
).mount("#app");

if (import.meta.env.PROD) void registerWorker("stories", navigator);
