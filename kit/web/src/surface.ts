import type { Bitmap } from "@tickertape/core";

// The two small interfaces the Screen_Printer draws and waits through (browser-printing,
// Requirements 6 and 7). The canvas Surface lives in the DOM entry. A Memory_Surface lives in
// kit/web/test/. The core never touches a canvas or a real timer.

export interface Surface {
  /** `totalRows` is the final height of the paper, when it is known before the first row (press-feeding, Requirement 4.1). */
  begin(info: { widthDots: number; marginLeftDots: number; marginRightDots: number; totalRows?: number; blankTailRows?: number }): void;
  /** Tile `index` holds the rows decoded so far. Show only the first `visibleRows` of it. */
  paintTile(index: number, tile: Bitmap, visibleRows: number): void;
  /** The paper shows only its last `rows` rows, at the bottom of its box: the screen feeds the receipt in reverse (downward-feed spec). Absent means the whole paper shows. */
  reveal?(rows: number): void;
  detach(): void;
  clear(): void;
  /** Drops the Tiles from index `tiles` on, after a stub is torn off (stub-additions, Requirement 5.5). */
  trim(tiles: number): void;
}

export interface Clock {
  sleep(ms: number): Promise<void>;
}
