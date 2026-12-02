import type { Clock } from "@tickertape/web";

/**
 * The Clock the app gives `usePrinting`. It waits with `setTimeout`, so a browser test that installs a fake clock
 * holds the feed still, and a unit test can pass a fake clock of its own.
 */
export const timerClock: Clock = { sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) };
