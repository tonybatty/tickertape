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
  /** When present, the surface sets `--tt-feed` on it: the bottom of the newest row (press-slot). */
  style?: { setProperty(name: string, value: string): void };
}
export interface CanvasDocument {
  createElement(tag: "canvas"): CanvasLike;
}

export function canvasSurface(
  container: SurfaceContainer,
  doc: CanvasDocument = document as unknown as CanvasDocument,
  devicePixelRatio: number = globalThis.devicePixelRatio ?? 1,
  /** Called after each paint with the bottom of the newest row, in CSS pixels from the top of the container. */
  onFeed?: (bottomPx: number) => void,
): Surface {
  const ratio = devicePixelRatio > 0 ? devicePixelRatio : 1;
  const tiles: { canvas: CanvasLike; context: ContextLike; painted: number }[] = [];
  let scale = 1;
  let marginLeft = 0;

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
    style.imageRendering = "pixelated";
    const context = canvas.getContext("2d") as ContextLike | null;
    if (context === null) return undefined;
    container.appendChild(canvas as never);
    const held = { canvas, context, painted: 0 };
    tiles[index] = held;
    return held;
  }

  return {
    begin({ widthDots, marginLeftDots, marginRightDots, totalRows }): void {
      // The largest whole number of device pixels to a dot that fits the paper, or 1.
      const paperDots = widthDots + marginLeftDots + marginRightDots;
      scale = Math.max(1, Math.floor((container.clientWidth * ratio) / paperDots)) || 1;
      marginLeft = marginLeftDots;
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
      // The bottom of the newest row: the Tiles above it are whole, and this one is painted to `rows`.
      let top = 0;
      for (let i = 0; i < index; i++) top += (tiles[i]?.canvas.height ?? 0) * scale / ratio;
      let bottom = top + (rows * scale) / ratio;
      // A page may shrink the canvas to fit a narrow screen. Then the newest row is where the browser put it, not where the dots say (press-slot).
      const shown = held.canvas as unknown as { offsetTop?: number; offsetHeight?: number };
      if (typeof shown.offsetTop === "number" && typeof shown.offsetHeight === "number" && shown.offsetHeight > 0) {
        bottom = shown.offsetTop + (rows / held.canvas.height) * shown.offsetHeight;
      }
      container.style?.setProperty("--tt-feed", `${bottom}px`);
      onFeed?.(bottom);
    },

    detach(): void {
      container.setAttribute("data-torn", "true");
    },

    clear(): void {
      for (const held of tiles) if (held !== undefined) container.removeChild(held.canvas as never);
      tiles.length = 0;
      container.removeAttribute("data-torn");
      container.style?.setProperty("--tt-feed", "0px");
    },

    trim(count): void {
      for (const held of tiles.slice(Math.max(0, count))) if (held !== undefined) container.removeChild(held.canvas as never);
      tiles.length = Math.min(tiles.length, Math.max(0, count));
    },
  };
}
