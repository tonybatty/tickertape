import { describe, expect, test } from "vitest";
import { canvasSurface } from "../src/dom/index.js";

// Feature: downward-feed. Property 5 (fit, Requirement 3.1) and Property 1 (reveal, Requirement 1.3), in the canvas Surface.

function setup(clientWidth: number, ratio = 1) {
  const canvases: { width: number; height: number; style: Record<string, string> }[] = [];
  const doc = {
    createElement: () => {
      const canvas = {
        width: 0,
        height: 0,
        style: {} as Record<string, string>,
        getContext: () => ({ createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: () => undefined }),
      };
      canvases.push(canvas);
      return canvas;
    },
  };
  const attrs = new Map<string, string>();
  const container = {
    clientWidth,
    style: { height: "" },
    appendChild: () => undefined,
    removeChild: () => undefined,
    setAttribute: (n: string, v: string) => void attrs.set(n, v),
    removeAttribute: (n: string) => void attrs.delete(n),
  };
  return { canvases, attrs, container, surface: canvasSurface(container, doc as never, ratio) };
}

describe("fit to the column", () => {
  test("a paper wider than its box is zoomed down to the box and smoothed, and keeps its proportions", () => {
    const { canvases, surface } = setup(358);
    surface.begin({ widthDots: 576, marginLeftDots: 0, marginRightDots: 0, totalRows: 100 });
    expect(Number(canvases[0]!.style["zoom"])).toBeCloseTo(358 / 576, 5);
    expect(canvases[0]!.style["imageRendering"]).toBe("auto");
    // The zoom shrinks width and height together.
    expect(canvases[0]!.style["width"]).toBe("576px");
    expect(canvases[0]!.style["height"]).toBe("100px");
  });

  test("a paper that fits is not zoomed and stays dot-exact", () => {
    const { canvases, surface } = setup(640);
    surface.begin({ widthDots: 576, marginLeftDots: 0, marginRightDots: 0, totalRows: 100 });
    expect(canvases[0]!.style["zoom"]).toBeUndefined();
    expect(canvases[0]!.style["imageRendering"]).toBe("pixelated");
  });

  test("on a dense phone screen the paper fills its column instead of shrinking to a third", () => {
    const { canvases, surface } = setup(358, 3);
    surface.begin({ widthDots: 576, marginLeftDots: 0, marginRightDots: 0, totalRows: 100 });
    // 576 dots at 358 / 576 of a CSS pixel each, drawn on 3 device pixels to the CSS pixel.
    expect(Number.parseFloat(canvases[0]!.style["width"]!)).toBeCloseTo(358, 3);
  });
});

describe("reveal", () => {
  test("the box is as tall as the rows shown, and the mark is set; clear takes both away", () => {
    const { container, attrs, surface } = setup(640);
    surface.begin({ widthDots: 576, marginLeftDots: 0, marginRightDots: 0, totalRows: 100 });
    surface.reveal?.(0);
    expect(container.style.height).toBe("0px");
    expect(attrs.get("data-reveal")).toBe("on");
    surface.reveal?.(64);
    expect(container.style.height).toBe("64px");
    surface.clear();
    expect(attrs.has("data-reveal")).toBe(false);
    expect(container.style.height).toBe("");
  });
});
