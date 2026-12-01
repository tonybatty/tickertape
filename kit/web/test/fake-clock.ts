import type { Clock } from "../src/index.js";

/** A Clock that resolves at once and adds each sleep to a total. No test waits for real time. */
export interface FakeClock extends Clock {
  /** Every sleep asked for, in milliseconds. */
  readonly sleeps: number[];
  totalMs(): number;
}

export function createFakeClock(): FakeClock {
  const sleeps: number[] = [];
  return {
    sleeps,
    sleep(ms: number): Promise<void> {
      sleeps.push(ms);
      return Promise.resolve();
    },
    totalMs: () => sleeps.reduce((sum, ms) => sum + ms, 0),
  };
}
