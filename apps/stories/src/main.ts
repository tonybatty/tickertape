import { registerWorker } from "@tickertape/deploy";
import { createPrintNow, shelfFromSearch, wantsPrintNow } from "@tickertape/web";
import { applyLook, browserEnv, browserReducedMotion, browserStorage, canvasSurface, showPrinter as showPrinterOnce, type SurfaceContainer } from "@tickertape/web/dom";
import stories from "virtual:stories";
import { createApp } from "vue";
import { createStoriesApp } from "./app.js";
import { timerClock } from "./clock.js";
import "@tickertape/web/press.css";
import "@tickertape/web/newspaper.css";
import "./style.css";

// The browser glue. Every decision is in a plain function. This file holds the real storage (localStorage, through
// browserStorage), the one call of Math.random, the DOM scrolling and the worker.

/** Scrolls once, smoothly, when a print starts and the printer is out of view. The page never follows the paper (downward-feed spec). */
function showPrinter(): void {
  showPrinterOnce(document, window);
}

// Print now: a scheduled link with print=now prints one story with no click (print-now spec). The flag is at module level.
const printNowOnce = createPrintNow();
const printNow = wantsPrintNow(window.location.search)
  ? { shelf: shelfFromSearch(window.location.search), start: (run: () => Promise<unknown>) => printNowOnce({ address: window.location, history: window.history, run }) }
  : undefined;

createApp(
  createStoriesApp({
    stories,
    storage: browserStorage(),
    random: Math.random,
    clock: timerClock,
    env: browserEnv(),
    reducedMotion: () => browserReducedMotion(),
    makeSurface: (element) => canvasSurface(element as SurfaceContainer),
    showPrinter,
    setLook: (dark) => void applyLook(document.documentElement, dark),
    ...(printNow !== undefined ? { printNow } : {}),
  }),
).mount("#app");

if (import.meta.env.PROD) void registerWorker("stories", navigator);
