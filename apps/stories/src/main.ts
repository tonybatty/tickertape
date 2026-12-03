import { registerWorker } from "@tickertape/deploy";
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
    scrollToEnd: () => window.scrollTo({ top: document.documentElement.scrollHeight }),
    scrollTo: (top, behavior) => window.scrollTo({ top, behavior }),
    measure: () => ({ receiptTop: receiptElement()?.getBoundingClientRect().top ?? 0, scrollTop: window.scrollY }),
  }),
).mount("#app");

if (import.meta.env.PROD) void registerWorker("stories", navigator);
