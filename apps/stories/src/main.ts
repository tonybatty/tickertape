import { registerWorker } from "@tickertape/deploy";
import { createPrintNow, shelfFromSearch, wantsPrintNow } from "@tickertape/web";
import { applyLook, browserEnv, browserReducedMotion, browserStorage, canvasSurface, type SurfaceContainer } from "@tickertape/web/dom";
import stories from "virtual:stories";
import { createApp } from "vue";
import { createStoriesApp } from "./app.js";
import { timerClock } from "./clock.js";
import "@tickertape/web/press.css";
import "@tickertape/web/newspaper.css";
import "./style.css";

// The browser glue. Every decision is in a plain function. This file holds the real storage (localStorage, through
// browserStorage), the one call of Math.random, the DOM scrolling and the worker.

/** Scrolls the page once, if needed, so the whole press, body included, is above the fixed key panel with 12 px to spare (press-slot, Requirement 1.8). Nothing scrolls while the paper feeds. */
function clearDock(): void {
  const press = document.querySelector('[data-testid="receipt"] [data-window="on"]');
  if (press === null) return;
  // The panel floats 16 px above the bottom, so its top is measured, not its height.
  const edge = (document.querySelector('[data-testid="dock"]')?.getBoundingClientRect().top ?? window.innerHeight) - 12;
  const bottom = press.getBoundingClientRect().bottom;
  if (bottom > edge) window.scrollBy({ top: bottom - edge });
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
    makeSurface: (element) => canvasSurface(element as SurfaceContainer),
    clearDock,
    setLook: (dark) => void applyLook(document.documentElement, dark),
    ...(printNow !== undefined ? { printNow } : {}),
    scrollTo: (top, behavior) => window.scrollTo({ top, behavior }),
    measure: () => ({ receiptTop: receiptElement()?.getBoundingClientRect().top ?? 0, scrollTop: window.scrollY }),
  }),
).mount("#app");

if (import.meta.env.PROD) void registerWorker("stories", navigator);
