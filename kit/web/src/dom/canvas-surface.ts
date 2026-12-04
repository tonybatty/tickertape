import { TILE_ROWS } from "../geometry.js";
import { bitmapToRgba } from "../paper.js";
import type { Surface } from "../surface.js";

// The canvas Surface (browser-printing, Requirement 7). It makes one canvas per Tile and paints
// the dots of the Bitmap. It holds no decisions: the Screen_Printer says what to paint and when.

interface ContextLike {
  createImageData(width: number, height: number): { data: Uint8ClampedArray };
  putImageData(image: never, x: number, y: number): void;
}
interface CanvasLike {
  width: number;
  height: number;
  style: Record<string, string> | CSSStyleDeclaration;
  getContext(kind: "2d"): unknown;
}
export interface SurfaceContainer {
  clientWidth: number;
  appendChild(child: never): unknown;
  removeChild(child: never): unknown;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  /** When present, `reveal` sets its height (CSS px) to the rows shown (downward-feed spec). */
  style?: { height: string };
}
export interface CanvasDocument {
  createElement(tag: "canvas"): CanvasLike;
}

export function canvasSurface(
  container: SurfaceContainer,
  doc: CanvasDocument = document as unknown as CanvasDocument,
  devicePixelRatio: number = globalThis.devicePixelRatio ?? 1,
): Surface {
  const ratio = devicePixelRatio > 0 ? devicePixelRatio : 1;
  const tiles: { canvas: CanvasLike; context: ContextLike; painted: number }[] = [];
  let scale = 1;
  let marginLeft = 0;
  /** Fit to the column (downward-feed spec, Requirement 3): 1, or less when the paper is wider than its box. Applied as CSS zoom, so the layout shrinks with it. */
  let fit = 1;
  let natural = 0;
  /** The rows of the paper shown by `reveal`, or undefined when the whole paper shows. */
  let revealed: number | undefined;
  /** The blank rows at the foot of the finished receipt, from `begin`. */
  let blankTail = 0;
  let watcher: { observe(el: unknown): void; disconnect(): void } | undefined;

  /** The width inside the paper's side margins (receipt-paper-size spec): the print area. Without a style reader, the whole width. */
  function contentWidth(): number {
    const read = (globalThis as { getComputedStyle?: (el: unknown) => { paddingLeft: string; paddingRight: string } }).getComputedStyle;
    if (read === undefined) return container.clientWidth;
    try {
      const s = read(container);
      return container.clientWidth - (parseFloat(s.paddingLeft) || 0) - (parseFloat(s.paddingRight) || 0);
    } catch {
      return container.clientWidth;
    }
  }

  /**
   * Hard dot edges whenever a dot covers one device pixel or more, as on a Retina screen where 576 dots take 792 device pixels.
   * Smoothed when dots are squeezed below one device pixel, where nearest-neighbour would drop whole rows and columns of dots.
   */
  function rendering(): string {
    return scale * fit >= 1 ? "pixelated" : "auto";
  }

  /** A canvas for Tile `index`, `height` rows tall, added to the container. Undefined when the browser gives no 2d context. */
  function make(index: number, width: number, height: number): (typeof tiles)[number] | undefined {
    const canvas = doc.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const style = canvas.style as Record<string, string>;
    style.width = `${(width * scale) / ratio}px`;
    style.height = `${(height * scale) / ratio}px`;
    style.marginLeft = `${(marginLeft * scale) / ratio}px`;
    style.display = "block";
    style.imageRendering = rendering();
    if (fit < 1) style.zoom = String(fit);
    const context = canvas.getContext("2d") as ContextLike | null;
    if (context === null) return undefined;
    container.appendChild(canvas as never);
    const held = { canvas, context, painted: 0 };
    tiles[index] = held;
    return held;
  }

  /** Reads the box width and zooms every canvas to fit it. A smoothed picture replaces the dot-exact one when it is shrunk. */
  /** The blank paper above the first row, which the page's CSS gives the box as padding (printer-finish spec): the lip and its shadow lie on it. */
  function leadPx(): number {
    const read = (globalThis as { getComputedStyle?: (el: unknown) => { paddingTop: string } }).getComputedStyle;
    if (read === undefined) return 0;
    try {
      return parseFloat(read(container).paddingTop) || 0;
    } catch {
      return 0;
    }
  }

  /**
   * Shows no more than KEEP_TAIL_PX of the blank paper at the foot of the receipt (screen only; the real paper keeps its tail). The last canvases
   * are pulled down by a negative margin and clipped, so the box ends where the tear is. Returns the rows left out.
   */
  const KEEP_TAIL_PX = 13;
  function trimTail(): number {
    let left = Math.max(0, blankTail - Math.ceil((KEEP_TAIL_PX * ratio) / (scale * fit)));
    const total = left;
    for (let i = tiles.length - 1; i >= 0; i -= 1) {
      const held = tiles[i];
      if (held === undefined) continue;
      const rows = Math.min(held.canvas.height, left);
      left -= rows;
      const cut = `${(rows * scale) / ratio}px`;
      const style = held.canvas.style as Record<string, string>;
      style.marginBottom = rows > 0 ? `-${cut}` : "";
      style.clipPath = rows > 0 ? `inset(0 0 ${cut} 0)` : "";
    }
    return total - left;
  }

  function setRevealHeight(): void {
    if (revealed === undefined || container.style === undefined) return;
    const cut = blankTail > 0 ? trimTail() : 0;
    const rows = Math.max(0, revealed - cut);
    container.style.height = `${(rows * scale * fit) / ratio + leadPx()}px`;
  }

  function refit(): void {
    const width = contentWidth();
    fit = natural > 0 && width > 0 ? Math.min(1, width / natural) : 1;
    for (const held of tiles) {
      if (held === undefined) continue;
      const style = held.canvas.style as Record<string, string>;
      style.zoom = fit < 1 ? String(fit) : "";
      style.imageRendering = rendering();
    }
    setRevealHeight();
  }

  return {
    begin({ widthDots, marginLeftDots, marginRightDots, totalRows, blankTailRows }): void {
      blankTail = blankTailRows ?? 0;
      // The largest whole number of device pixels to a dot that fits the paper, or 1.
      const paperDots = widthDots + marginLeftDots + marginRightDots;
      const fits = (contentWidth() * ratio) / paperDots;
      scale = Math.max(1, Math.floor(fits)) || 1;
      // On a dense screen (a phone) one device pixel a dot leaves the paper narrower than its column, so it fills the column and is smoothed.
      if (Math.floor(fits) === 1 && ratio > 1) scale = (contentWidth() * ratio) / widthDots;
      marginLeft = marginLeftDots;
      // The paper box is the printable width (576 dots on 80 mm paper); the blank edges are not drawn, see press.css.
      natural = (widthDots * scale) / ratio;
      refit();
      watcher?.disconnect();
      const Observer = (globalThis as { ResizeObserver?: new (cb: () => void) => { observe(el: unknown): void; disconnect(): void } }).ResizeObserver;
      if (Observer !== undefined) {
        watcher = new Observer(refit);
        watcher.observe(container);
      }
      // The paper is made at its final height up front, so the page does not grow while it feeds (press-feeding, Requirement 4.1).
      if (totalRows !== undefined && totalRows > 0) {
        for (let i = 0; i * TILE_ROWS < totalRows; i++) make(i, widthDots, Math.min(TILE_ROWS, totalRows - i * TILE_ROWS));
      }
    },

    paintTile(index, tile, visibleRows): void {
      const held = tiles[index] ?? make(index, tile.width, tile.height);
      if (held === undefined) return;
      if (tile.height > held.canvas.height) {
        // A Tile that grew after its first paint. Setting the height clears a real canvas, so
        // the rows drawn before are painted again from the Bitmap below.
        held.canvas.height = tile.height;
        (held.canvas.style as Record<string, string>).height = `${(tile.height * scale) / ratio}px`;
        held.painted = 0;
      }
      const rows = Math.min(visibleRows, tile.height);
      if (rows <= held.painted) return;
      // Only the rows that are new since the last call, so a long receipt stays cheap to feed.
      const row = tile.width * 4;
      const fresh = held.context.createImageData(tile.width, rows - held.painted);
      fresh.data.set(bitmapToRgba(tile, rows).subarray(held.painted * row));
      held.context.putImageData(fresh as never, 0, held.painted);
      held.painted = rows;
    },

    reveal(rows): void {
      // The box is as tall as the last `rows` rows. The canvases hang from its bottom (press.css), so the top ones are clipped until they are revealed.
      revealed = Math.max(0, rows);
      container.setAttribute("data-reveal", "on");
      setRevealHeight();
    },

    detach(): void {
      container.setAttribute("data-torn", "true");
    },

    clear(): void {
      for (const held of tiles) if (held !== undefined) container.removeChild(held.canvas as never);
      tiles.length = 0;
      container.removeAttribute("data-torn");
      container.removeAttribute("data-reveal");
      revealed = undefined;
      if (container.style !== undefined) container.style.height = "";
    },

    trim(count): void {
      for (const held of tiles.slice(Math.max(0, count))) if (held !== undefined) container.removeChild(held.canvas as never);
      tiles.length = Math.min(tiles.length, Math.max(0, count));
    },
  };
}
