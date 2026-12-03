import { createBitmap, getDot, setDot, type Bitmap } from "../raster/bitmap.js";
import { fillContours, type Contour } from "../raster/type/fill.js";

// Drawing tools for the engravings. Everything here sets one-bit dots, never grey, and uses no
// clock and no Math.random, so the same call always gives the same dots.

export interface Box {
  /** Dots. A whole number of 1 or more. */
  width: number;
  height: number;
  /** Changes the scatter of fog, rain and stars. The same seed gives the same dots. Default 1. */
  seed?: number;
}

/** A small seeded random source (mulberry32). Returns numbers from 0 up to but not including 1. */
export function random(seed: number): () => number {
  let state = (seed | 0) + 0x6d2b79f5;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A blank Bitmap for a Box. A size that is not a whole number of 1 or more throws, as `createBitmap` does. */
export function canvas(box: Box): Bitmap {
  return createBitmap(box.width, box.height);
}

/** A line one dot thick, by Bresenham's rule. */
export function line(b: Bitmap, x0: number, y0: number, x1: number, y1: number): void {
  let x = Math.round(x0);
  let y = Math.round(y0);
  const endX = Math.round(x1);
  const endY = Math.round(y1);
  const dx = Math.abs(endX - x);
  const dy = -Math.abs(endY - y);
  const sx = x < endX ? 1 : -1;
  const sy = y < endY ? 1 : -1;
  let error = dx + dy;
  for (;;) {
    setDot(b, x, y, true);
    if (x === endX && y === endY) return;
    const doubled = 2 * error;
    if (doubled >= dy) {
      error += dy;
      x += sx;
    }
    if (doubled <= dx) {
      error += dx;
      y += sy;
    }
  }
}

/** An open run of lines through the points. */
export function polyline(b: Bitmap, points: readonly (readonly [number, number])[], closed = false): void {
  for (let i = 0; i + 1 < points.length; i++) line(b, points[i]![0], points[i]![1], points[i + 1]![0], points[i + 1]![1]);
  if (closed && points.length > 2) {
    const last = points[points.length - 1]!;
    line(b, last[0], last[1], points[0]![0], points[0]![1]);
  }
}

/** An arc one dot thick. Angles are in turns (0 is right, 0.25 is down, as rows grow downward). */
export function arc(b: Bitmap, cx: number, cy: number, r: number, fromTurn = 0, toTurn = 1): void {
  const steps = Math.max(8, Math.ceil(2 * Math.PI * r * Math.abs(toTurn - fromTurn) * 1.5));
  let previous: [number, number] | undefined;
  for (let i = 0; i <= steps; i++) {
    const angle = 2 * Math.PI * (fromTurn + ((toTurn - fromTurn) * i) / steps);
    const point: [number, number] = [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
    if (previous !== undefined) line(b, previous[0], previous[1], point[0], point[1]);
    previous = point;
  }
}

/** The points of an arc, for building shapes. */
export function arcPoints(cx: number, cy: number, r: number, fromTurn: number, toTurn: number, steps = 24): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = 2 * Math.PI * (fromTurn + ((toTurn - fromTurn) * i) / steps);
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  });
}

/** Turns a list of [x, y] points into a Contour. */
export const contourOf = (points: readonly (readonly [number, number])[]): Contour => points.flatMap(([x, y]) => [x, y]);

/** A mask of the polygons (ink where they cover). */
export function maskOf(box: Box, contours: readonly Contour[]): Bitmap {
  const mask = canvas(box);
  fillContours(mask, contours, 0.5);
  return mask;
}

/** Contours given on a 0 to 1 square, stretched to a rectangle of the Box. */
export function unitContours(unit: readonly (readonly number[])[], x: number, y: number, w: number, h: number): Contour[] {
  return unit.map((points) => points.map((value, i) => (i % 2 === 0 ? x + value * w : y + value * h)));
}

/** The one-dot border of a mask: a masked dot with a neighbour that is not masked or is off the Bitmap. */
export function outlineOf(mask: Bitmap): Bitmap {
  const out = createBitmap(mask.width, mask.height);
  for (let y = 0; y < mask.height; y++) {
    for (let x = 0; x < mask.width; x++) {
      if (getDot(mask, x, y) === 0) continue;
      if (
        getDot(mask, x - 1, y) === 0 ||
        getDot(mask, x + 1, y) === 0 ||
        getDot(mask, x, y - 1) === 0 ||
        getDot(mask, x, y + 1) === 0
      ) {
        setDot(out, x, y, true);
      }
    }
  }
  return out;
}

export type HatchDirection = "horizontal" | "vertical" | "rising" | "falling";

export interface Hatch {
  /** Distance in dots from one line to the next, along a row (or a column for vertical). At least 3. Default 4. */
  pitch?: number;
  direction?: HatchDirection;
  /**
   * Draws a second set of lines across the first where this returns true, so a part of the shape reads
   * darker without any grey. It gets the dot position. Default none.
   */
  darker?: (x: number, y: number) => boolean;
}

/** The smallest pitch. Lines one dot thick this far apart are one third ink, so a filled shape never goes dark. */
export const MIN_PITCH = 3;

function onLine(x: number, y: number, direction: HatchDirection, pitch: number): boolean {
  switch (direction) {
    case "horizontal":
      return y % pitch === 0;
    case "vertical":
      return x % pitch === 0;
    case "rising":
      return (((x + y) % pitch) + pitch) % pitch === 0;
    case "falling":
      return (((x - y) % pitch) + pitch) % pitch === 0;
  }
}

/** Lines across the masked area only. Never solid: lines are one dot thick and `pitch` or more apart. */
export function hatchOf(mask: Bitmap, hatch: Hatch = {}): Bitmap {
  const pitch = Math.max(MIN_PITCH, Math.round(hatch.pitch ?? 4));
  const direction = hatch.direction ?? "rising";
  const crossDirection: HatchDirection = direction === "rising" ? "falling" : direction === "falling" ? "rising" : direction === "horizontal" ? "vertical" : "horizontal";
  const out = createBitmap(mask.width, mask.height);
  for (let y = 0; y < mask.height; y++) {
    for (let x = 0; x < mask.width; x++) {
      if (getDot(mask, x, y) === 0) continue;
      if (onLine(x, y, direction, pitch) || (hatch.darker?.(x, y) === true && onLine(x, y, crossDirection, pitch * 2))) {
        setDot(out, x, y, true);
      }
    }
  }
  return out;
}

/** Puts every inked dot of `source` onto `target`. The sizes must match. */
export function overlay(target: Bitmap, source: Bitmap, dx = 0, dy = 0): void {
  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) if (getDot(source, x, y) === 1) setDot(target, x + dx, y + dy, true);
  }
}

/** Removes the masked area from the Bitmap, so a shape in front hides lines behind it. */
export function erase(target: Bitmap, mask: Bitmap): void {
  for (let y = 0; y < target.height; y++) {
    for (let x = 0; x < target.width; x++) if (getDot(mask, x, y) === 1) setDot(target, x, y, false);
  }
}

/** A shape drawn as its outline and lines across its inside, onto `target`, hiding what was behind it. */
export function engraveMask(target: Bitmap, mask: Bitmap, hatch?: Hatch): void {
  erase(target, mask);
  overlay(target, outlineOf(mask));
  overlay(target, hatchOf(mask, hatch));
}
