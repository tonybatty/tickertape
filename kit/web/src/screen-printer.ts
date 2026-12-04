import type { Bitmap, CutMark, NormalizedDeviceProfile } from "@tickertape/core";
import { TILE_ROWS, paperGeometry, tileBitmap, tileCount } from "./geometry.js";
import { paperFromBytes } from "./paper.js";
import { PRESS_FEED_LONGEST_SECONDS, type WebDeviceProfile } from "./profile.js";
import { removeRows } from "./stubs.js";
import type { Clock, Surface } from "./surface.js";
import { toEscposProfile, type OpenResult, type SendResult, type Transport } from "./transport.js";

// The Screen_Printer (browser-printing, Requirements 6 and 20): a Transport that draws the
// receipt on the page. It owns no copy of the whole Bitmap. It owns the bytes it has been sent,
// and every row it shows is read back from those bytes by the real ESC/POS decoder, so a stalled
// or failed job stops the paper by construction.

import { STEP_ROWS, planFeed, stepShares, tailShares } from "./feed-step.js";

export interface ScreenPrinter extends Transport {
  readonly id: "screen";
  consumedBytes(): number;
  shownRows(): number;
  /** True when the Slip detached. Works only when the paper has stopped (done or failed). */
  tearOff(): boolean;
  onTear(listener: () => void): () => void;
  /** Ends the waits of the feed for the current Job. Changes no byte and no result. True only while the paper is feeding. */
  finishFeed(): boolean;
  /** The tear lines and partial cuts of the receipt, from `runJob`. Kept until the next call; `open()` keeps them. */
  setCutMarks(marks: readonly CutMark[]): void;
  /** The final height of the paper in dots, from `runJob`. Given to the Surface at `open()`, and it caps the feed at the longest feed. Kept until the next call. */
  setTotalRows(rows: number): void;
  /** The share of black dots of each 32-row step of the final receipt, from `stepShares`. It makes the longest feed exact. Kept until the next call. */
  setBlackShares(shares: readonly number[]): void;
  /**
   * The finished receipt, from `runJob`. With it the screen feeds in reverse (downward-feed spec): the bottom of the receipt comes out first and the
   * masthead last, so the finished paper reads top to bottom with nothing flipping. The bytes, the steps and the waits do not change. Kept until the next call.
   * shortcut: without it the screen feeds top to bottom, as before; `usePrinting` always gives it.
   */
  setFinalBitmap(bitmap: Bitmap): void;
  /** The marks the paper has fed to and that are not torn, in order, with rows as the paper shows them now. */
  tearPoints(): readonly CutMark[];
  /** Tears off the stub below tear point `index`. Works only when the paper has stopped. */
  tearOffAt(index: number): boolean;
}

export function createScreenPrinter(o: {
  surface: Surface;
  profile: WebDeviceProfile;
  clock: Clock;
  /** Read at each `open()`. Absent means false. */
  reducedMotion?: () => boolean;
}): ScreenPrinter {
  const { surface, profile, clock } = o;
  let device: NormalizedDeviceProfile | undefined;
  let received: Uint8Array = new Uint8Array(0);
  let shown = 0;
  let opened = false;
  let stopped = false;
  let torn = false;
  let sending = false;
  let skipping = false;
  let feeding = false;
  let skipped: Promise<void> = Promise.resolve();
  let skip: () => void = () => {};
  const listeners = new Set<() => void>();
  /** The paper decoded from every byte received, before any stub was torn off. */
  let paper: Bitmap | null = null;
  let marks: readonly CutMark[] = [];
  let totalRows: number | undefined;
  let blackShares: readonly number[] | undefined;
  let finalBitmap: Bitmap | undefined;
  /** The lowest Tile painted so far in a reverse feed. */
  let lowestTile = Number.POSITIVE_INFINITY;
  /** Rows taken out by torn stubs, in the rows of `paper`: [from, to). They never overlap. */
  let removed: [number, number][] = [];

  /** Rows of `paper` above `row` that a torn stub took out. */
  const removedAbove = (row: number): number =>
    removed.reduce((sum, [from, to]) => sum + Math.max(0, Math.min(to, row) - from), 0);
  const isRemoved = (row: number): boolean => removed.some(([from, to]) => row >= from && row < to);

  /** The marks shown and not torn, with their index in `marks`. In a reverse feed the rows shown are the last ones. */
  function shownMarks(): { index: number; mark: CutMark }[] {
    const isShown = (row: number): boolean => (finalBitmap === undefined ? row <= shown : row >= finalBitmap.height - shown);
    return marks.flatMap((mark, index) => (isShown(mark.row) && !isRemoved(mark.row) ? [{ index, mark }] : []));
  }

  function tell(): void {
    for (const listener of [...listeners]) {
      try {
        listener();
      } catch {
        // A listener that throws does not stop the others.
      }
    }
  }

  /** Paints the Tiles that the rows `from` to `to` touch, each once. */
  function paint(bitmap: Bitmap, from: number, to: number): void {
    if (to <= from) return;
    for (let i = Math.floor(from / TILE_ROWS); i <= Math.floor((to - 1) / TILE_ROWS); i++) {
      const tile = tileBitmap(bitmap, i);
      surface.paintTile(i, tile, Math.max(0, Math.min(tile.height, to - i * TILE_ROWS)));
    }
  }

  /** Shows rows `from` to `to` of the feed: forward, the Tiles they touch; in reverse, the last `to` rows of the finished receipt. */
  function show(bitmap: Bitmap, from: number, to: number): void {
    if (finalBitmap === undefined) {
      paint(bitmap, from, to);
      return;
    }
    const first = Math.floor((finalBitmap.height - to) / TILE_ROWS);
    for (let i = Math.min(lowestTile - 1, tileCount(finalBitmap.height) - 1); i >= first && i >= 0; i--) {
      const tile = tileBitmap(finalBitmap, i);
      surface.paintTile(i, tile, tile.height);
    }
    lowestTile = Math.min(lowestTile, Math.max(0, first));
    surface.reveal?.(to);
  }

  const reduced = (): boolean => {
    try {
      return o.reducedMotion?.() === true;
    } catch {
      return false;
    }
  };

  return {
    id: "screen",

    async open(): Promise<OpenResult> {
      try {
        const normal = toEscposProfile(profile);
        if (!normal.ok) return { ok: false, reason: "draw-failed" };
        device = normal.profile;
        surface.clear();
        const head = device.printer.printHeadWidth;
        const { marginLeftDots, marginRightDots } = paperGeometry(head, profile.web.paperMm, device.printer.dotsPerMm, head);
        // The blank rows at the foot of the finished receipt: the screen shows only a short end of them (printer-finish spec, Requirement 8).
        let blankTailRows = 0;
        if (finalBitmap !== undefined) {
          const stride = Math.ceil(finalBitmap.width / 8);
          const blank = (row: number): boolean => finalBitmap!.data.subarray(row * stride, (row + 1) * stride).every((byte) => byte === 0);
          while (blankTailRows < finalBitmap.height && blank(finalBitmap.height - 1 - blankTailRows)) blankTailRows += 1;
        }
        surface.begin({ widthDots: head, marginLeftDots, marginRightDots, ...(totalRows !== undefined ? { totalRows } : {}), ...(blankTailRows > 0 ? { blankTailRows } : {}) });
        // A reverse feed starts with no paper out: the full-height box is made, and nothing of it shows.
        if (finalBitmap !== undefined) surface.reveal?.(0);
        received = new Uint8Array(0);
        shown = 0;
        lowestTile = Number.POSITIVE_INFINITY;
        paper = null;
        removed = [];
        opened = true;
        stopped = false;
        torn = false;
        sending = false;
        feeding = false;
        skipping = false;
        skipped = new Promise<void>((resolve) => {
          skip = resolve;
        });
        if (reduced()) {
          skipping = true;
          skip();
        }
        return { ok: true };
      } catch {
        return { ok: false, reason: "draw-failed" };
      }
    },

    async send(chunk: Uint8Array): Promise<SendResult> {
      if (!opened || stopped || device === undefined) return { ok: false, reason: "write-failed", acceptedBytes: received.length };
      sending = true;
      try {
        const next = new Uint8Array(received.length + chunk.length);
        next.set(received);
        next.set(chunk, received.length);
        const decoded = paperFromBytes(next, next.length, device);
        if (!decoded.ok) {
          stopped = true;
          return { ok: false, reason: "draw-failed", acceptedBytes: received.length };
        }
        received = next;
        const bitmap = decoded.bitmap;
        paper = bitmap;
        const target = bitmap === null ? 0 : bitmap.height;
        if (bitmap !== null) {
          // A long receipt feeds faster, so it takes at most the longest feed.
          const base = profile.web.feedDotsPerSecond;
          const dotsPerSecond = totalRows !== undefined ? Math.max(base, totalRows / PRESS_FEED_LONGEST_SECONDS) : base;
          // shortcut: without setBlackShares the plan sees only the rows decoded so far, so the longest feed is not exact. runJob callers always give the shares.
          const rows = Math.max(totalRows ?? 0, target);
          const shares = finalBitmap !== undefined ? tailShares(finalBitmap) : (blackShares ?? stepShares(bitmap));
          const plan = planFeed({
            shares: Array.from({ length: Math.ceil(rows / STEP_ROWS) }, (_, i) => shares[i] ?? 0),
            rows,
            dotsPerSecond,
            ...(totalRows !== undefined ? { longestMs: PRESS_FEED_LONGEST_SECONDS * 1000 } : {}),
          });
          feeding = shown < target;
          while (shown < target) {
            if (skipping) {
              show(bitmap, shown, target);
              shown = target;
              break;
            }
            const step = Math.floor(shown / STEP_ROWS);
            const end = Math.min((step + 1) * STEP_ROWS, target);
            const stepRows = Math.min(STEP_ROWS, rows - step * STEP_ROWS);
            const ms = dotsPerSecond > 0 ? (plan[step] ?? 0) * ((end - shown) / stepRows) : 0;
            await Promise.race([clock.sleep(ms), skipped]);
            if (skipping) {
              show(bitmap, shown, target);
              shown = target;
              break;
            }
            show(bitmap, shown, end);
            shown = end;
          }
          feeding = false;
        }
        return { ok: true };
      } catch {
        // A clock or a surface that throws stops the paper. The raw error is not kept.
        stopped = true;
        return { ok: false, reason: "draw-failed", acceptedBytes: received.length };
      } finally {
        sending = false;
        feeding = false;
      }
    },

    async close(): Promise<void> {
      if (opened) stopped = true;
    },

    consumedBytes: () => received.length,
    shownRows: () => shown - removedAbove(shown),

    tearOff(): boolean {
      if (!opened || !stopped || torn || sending) return false;
      torn = true;
      surface.detach();
      tell();
      return true;
    },

    setCutMarks(next: readonly CutMark[]): void {
      marks = [...next].map((mark) => ({ ...mark })).sort((a, b) => a.row - b.row);
    },

    setTotalRows(rows: number): void {
      totalRows = Number.isFinite(rows) && rows > 0 ? Math.floor(rows) : undefined;
    },

    setFinalBitmap(bitmap: Bitmap): void {
      finalBitmap = bitmap;
      totalRows = bitmap.height;
    },

    setBlackShares(shares: readonly number[]): void {
      blackShares = [...shares];
    },

    tearPoints(): readonly CutMark[] {
      return shownMarks().map(({ mark }) => ({ style: mark.style, row: mark.row - removedAbove(mark.row) }));
    },

    tearOffAt(index: number): boolean {
      if (!opened || !stopped || torn || sending || paper === null) return false;
      const points = shownMarks();
      if (!Number.isInteger(index) || index < 0 || index >= points.length) return false;
      const { index: at, mark } = points[index]!;
      const end = marks[at + 1]?.row ?? paper.height;
      const to = Math.min(paper.height, Math.max(mark.row, end));
      if (to <= mark.row) return false;
      removed = [...removed, [mark.row, to]];
      // Removed from the last range to the first, so the rows of the earlier ranges keep their numbers.
      let visible = paper;
      for (const [from, until] of [...removed].sort((a, b) => b[0] - a[0])) visible = removeRows(visible, from, until);
      const tiles = tileCount(visible.height);
      // The rows below the tear changed, so every Tile is drawn again from the top.
      surface.clear();
      for (let i = 0; i < tiles; i++) {
        const tile = tileBitmap(visible, i);
        surface.paintTile(i, tile, tile.height);
      }
      surface.trim(tiles);
      tell();
      return true;
    },

    onTear(listener: () => void): () => void {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },

    finishFeed(): boolean {
      // Only a feed in progress can end: a sleep is pending or rows are still to be drawn.
      if (!opened || stopped || skipping || !feeding) return false;
      skipping = true;
      skip();
      return true;
    },
  };
}
