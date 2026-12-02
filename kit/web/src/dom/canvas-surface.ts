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

  return {
    begin({ widthDots, marginLeftDots, marginRightDots }): void {
      // The largest whole number of device pixels to a dot that fits the paper, or 1.
      const paperDots = widthDots + marginLeftDots + marginRightDots;
      scale = Math.max(1, Math.floor((container.clientWidth * ratio) / paperDots)) || 1;
      marginLeft = marginLeftDots;
    },

    paintTile(index, tile, visibleRows): void {
      let held = tiles[index];
      if (held === undefined) {
        const canvas = doc.createElement("canvas");
        canvas.width = tile.width;
        canvas.height = tile.height;
        const style = canvas.style as Record<string, string>;
        style.width = `${(tile.width * scale) / ratio}px`;
        style.height = `${(tile.height * scale) / ratio}px`;
        style.marginLeft = `${(marginLeft * scale) / ratio}px`;
        style.display = "block";
        style.imageRendering = "pixelated";
        const context = canvas.getContext("2d") as ContextLike | null;
        if (context === null) return;
        container.appendChild(canvas as never);
        held = { canvas, context, painted: 0 };
        tiles[index] = held;
      }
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

    detach(): void {
      container.setAttribute("data-torn", "true");
    },

    clear(): void {
      for (const held of tiles) if (held !== undefined) container.removeChild(held.canvas as never);
      tiles.length = 0;
      container.removeAttribute("data-torn");
    },

    trim(count): void {
      for (const held of tiles.slice(Math.max(0, count))) if (held !== undefined) container.removeChild(held.canvas as never);
      tiles.length = Math.min(tiles.length, Math.max(0, count));
    },
  };
}
