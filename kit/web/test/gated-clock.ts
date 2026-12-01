import type { Clock } from "../src/index.js";

/**
 * A Clock whose `sleep` never settles, and that records each call. It shows that `finishFeed()`
 * alone ends a wait. `settleFirst` lets the first sleeps resolve at once so a test can reach the
 * Nth sleep request. The sleep after those never settles and calls `onStuck` once.
 */
export interface GatedClock extends Clock {
  readonly sleeps: number[];
}

export function createGatedClock(options: { settleFirst?: number; onStuck?: () => void } = {}): GatedClock {
  const sleeps: number[] = [];
  const settleFirst = options.settleFirst ?? 0;
  let stuckCalled = false;
  return {
    sleeps,
    sleep(ms: number): Promise<void> {
      sleeps.push(ms);
      if (sleeps.length <= settleFirst) return Promise.resolve();
      if (!stuckCalled) {
        stuckCalled = true;
        options.onStuck?.();
      }
      return new Promise<void>(() => {});
    },
  };
}
