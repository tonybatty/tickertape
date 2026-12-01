import type { Bitmap } from "@tickertape/core";
import { describe, expect, test } from "vitest";
import {
  browserDownloader,
  browserEnv,
  browserReducedMotion,
  browserStorage,
  browserUsb,
  canvasSurface,
} from "../src/dom/index.js";
import { bitmapToRgba } from "../src/index.js";

// Requirements 7.1, 7.6, 9.6, 14.1, 20.8
// These tests use hand-made recording objects. No DOM library, no browser.

function bitmapOf(width: number, height: number, seed: number): Bitmap {
  const stride = width / 8;
  const data = new Uint8Array(stride * height);
  for (let i = 0; i < data.length; i++) data[i] = (i * 37 + seed) & 0xff;
  return { width, height, data };
}

interface FakeCanvas {
  width: number;
  height: number;
  style: Record<string, string>;
  puts: { x: number; y: number; width: number; height: number; data: Uint8ClampedArray }[];
  getContext(kind: string): unknown;
}

function fakeDocument() {
  const canvases: FakeCanvas[] = [];
  const doc = {
    createElement(tag: string): FakeCanvas {
      if (tag !== "canvas") throw new Error(`unexpected ${tag}`);
      const canvas: FakeCanvas = {
        width: 0,
        height: 0,
        style: {},
        puts: [],
        getContext: () => ({
          createImageData: (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
          putImageData: (image: { width: number; height: number; data: Uint8ClampedArray }, x: number, y: number) =>
            void canvas.puts.push({ x, y, width: image.width, height: image.height, data: image.data }),
        }),
      };
      canvases.push(canvas);
      return canvas;
    },
  };
  return { doc, canvases };
}

function fakeContainer(clientWidth: number) {
  const children: FakeCanvas[] = [];
  const attributes = new Map<string, string>();
  return {
    children,
    attributes,
    clientWidth,
    appendChild: (c: FakeCanvas) => void children.push(c),
    removeChild: (c: FakeCanvas) => void children.splice(children.indexOf(c), 1),
    setAttribute: (k: string, v: string) => void attributes.set(k, v),
    removeAttribute: (k: string) => void attributes.delete(k),
  };
}

describe("canvasSurface", () => {
  test("makes one canvas per Tile with the Tile size, a whole-pixel CSS size and pixelated scaling", () => {
    const { doc, canvases } = fakeDocument();
    const container = fakeContainer(1200);
    const surface = canvasSurface(container, doc, 1);
    surface.begin({ widthDots: 576, marginLeftDots: 32, marginRightDots: 32 });
    const a = bitmapOf(576, 40, 1);
    const b = bitmapOf(576, 24, 2);
    surface.paintTile(0, a, 40);
    surface.paintTile(1, b, 10);
    surface.paintTile(1, b, 24);
    expect(canvases).toHaveLength(2);
    expect(container.children).toEqual(canvases);
    expect([canvases[0]!.width, canvases[0]!.height]).toEqual([576, 40]);
    expect([canvases[1]!.width, canvases[1]!.height]).toEqual([576, 24]);
    // 1200 pixels hold the 640 dot paper once, so one dot is one pixel.
    expect(canvases[0]!.style.width).toBe("576px");
    expect(canvases[0]!.style.height).toBe("40px");
    expect(canvases[0]!.style.marginLeft).toBe("32px");
    expect(canvases[0]!.style.imageRendering).toBe("pixelated");
  });

  test("a wider screen gives a whole number of pixels to a dot, and a device pixel ratio is divided out", () => {
    const { doc, canvases } = fakeDocument();
    const wide = fakeContainer(1400);
    const surface = canvasSurface(wide, doc, 2);
    surface.begin({ widthDots: 384, marginLeftDots: 40, marginRightDots: 40 });
    surface.paintTile(0, bitmapOf(384, 8, 3), 8);
    // 1400 css pixels are 2800 device pixels. The paper is 464 dots, so 6 device pixels a dot.
    expect(canvases[0]!.style.width).toBe(`${(384 * 6) / 2}px`);
    expect(canvases[0]!.style.height).toBe(`${(8 * 6) / 2}px`);
  });

  test("paints pixels equal to bitmapToRgba, and only the rows that are new at each call", () => {
    const { doc, canvases } = fakeDocument();
    const surface = canvasSurface(fakeContainer(800), doc, 1);
    surface.begin({ widthDots: 384, marginLeftDots: 0, marginRightDots: 0 });
    const tile = bitmapOf(384, 50, 9);
    surface.paintTile(0, tile, 16);
    surface.paintTile(0, tile, 16);
    surface.paintTile(0, tile, 32);
    surface.paintTile(0, tile, 50);
    const puts = canvases[0]!.puts;
    expect(puts.map((p) => [p.y, p.height])).toEqual([
      [0, 16],
      [16, 16],
      [32, 18],
    ]);
    const joined = new Uint8ClampedArray(384 * 50 * 4);
    for (const p of puts) joined.set(p.data, p.y * 384 * 4);
    expect(joined).toEqual(bitmapToRgba(tile, 50));
  });

  test("clear removes the canvases and the torn mark, and detach marks the slip as torn", () => {
    const { doc } = fakeDocument();
    const container = fakeContainer(800);
    const surface = canvasSurface(container, doc, 1);
    surface.begin({ widthDots: 384, marginLeftDots: 0, marginRightDots: 0 });
    surface.paintTile(0, bitmapOf(384, 8, 1), 8);
    surface.detach();
    expect(container.attributes.get("data-torn")).toBe("true");
    surface.clear();
    expect(container.children).toHaveLength(0);
    expect(container.attributes.has("data-torn")).toBe(false);
  });
});

describe("browserDownloader", () => {
  test("makes a Blob, clicks a link with the right name and revokes the URL", () => {
    const log: string[] = [];
    const link = {
      href: "",
      download: "",
      click: () => void log.push(`click ${link.download} ${link.href}`),
      remove: () => void log.push("remove"),
    };
    const doc = {
      createElement: (tag: string) => (log.push(`create ${tag}`), link),
      body: { appendChild: () => void log.push("append") },
    };
    class FakeBlob {
      constructor(
        readonly parts: unknown[],
        readonly options: { type: string },
      ) {
        log.push(`blob ${options.type} ${(parts[0] as Uint8Array).length}`);
      }
    }
    const urls = {
      createObjectURL: (blob: unknown) => (log.push(blob instanceof FakeBlob ? "url" : "url?"), "blob:abc"),
      revokeObjectURL: (url: string) => void log.push(`revoke ${url}`),
    };
    browserDownloader({ document: doc, URL: urls, Blob: FakeBlob }).download("a.escpos", "application/octet-stream", new Uint8Array([1, 2, 3]));
    expect(log).toEqual([
      "blob application/octet-stream 3",
      "url",
      "create a",
      "append",
      "click a.escpos blob:abc",
      "remove",
      "revoke blob:abc",
    ]);
  });
});

describe("browserStorage", () => {
  test("turns a throwing setItem into a no-op and a throwing getItem into null", () => {
    const storage = browserStorage({
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("full");
      },
    });
    expect(() => storage.setItem("k", "v")).not.toThrow();
    expect(storage.getItem("k")).toBeNull();
  });

  test("passes values through when the storage works", () => {
    const map = new Map<string, string>();
    const storage = browserStorage({ getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v) });
    storage.setItem("k", "v");
    expect(storage.getItem("k")).toBe("v");
  });
});

describe("browserEnv and browserUsb", () => {
  test("read navigator.usb and isSecureContext from the object they are given", () => {
    const usb = { getDevices: () => Promise.resolve([]) };
    expect(browserUsb({ usb })).toBe(usb);
    expect(browserEnv({ navigator: { usb }, isSecureContext: true })).toEqual({ usb, isSecureContext: true });
  });

  test("return undefined when absent", () => {
    expect(browserUsb({})).toBeUndefined();
    expect(browserUsb(undefined)).toBeUndefined();
    const env = browserEnv({ navigator: {}, isSecureContext: false });
    expect(env.usb).toBeUndefined();
    expect(env.isSecureContext).toBe(false);
    expect(browserEnv({}).usb).toBeUndefined();
  });
});

describe("browserReducedMotion", () => {
  test("is true for matches true and false for matches false, and asks for the reduce setting", () => {
    const asked: string[] = [];
    const win = (matches: boolean) => ({ matchMedia: (q: string) => (asked.push(q), { matches }) });
    expect(browserReducedMotion(win(true))).toBe(true);
    expect(browserReducedMotion(win(false))).toBe(false);
    expect(asked).toEqual(["(prefers-reduced-motion: reduce)", "(prefers-reduced-motion: reduce)"]);
  });

  test("is false when matchMedia is missing or throws", () => {
    expect(browserReducedMotion({})).toBe(false);
    expect(
      browserReducedMotion({
        matchMedia: () => {
          throw new Error("no");
        },
      }),
    ).toBe(false);
  });
});
