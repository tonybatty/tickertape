import { getDot, setDot, type Bitmap } from "../raster/bitmap.js";
import {
  arc,
  arcPoints,
  canvas,
  contourOf,
  engraveMask,
  erase,
  hatchOf,
  line,
  maskOf,
  outlineOf,
  overlay,
  polyline,
  random,
  unitContours,
  type Box,
} from "./canvas.js";
import { drawCloud, subtract } from "./weather.js";

// Engravings for the Daily Haunt. Like the everyday ones they are lines only. Shapes are an outline
// with level or slanting lines inside, so a dark picture still prints light.

const unit = (box: Box): number => Math.min(box.width, box.height);

/** A shape given on a 0 to 1 square, centred in the Box and as large as the Box allows (keeping its proportions). */
function placed(box: Box, shape: readonly (readonly number[])[], aspect = 1, scale = 1): Bitmap {
  const h = Math.min(box.height * scale, (box.width * scale) / aspect);
  const w = h * aspect;
  return maskOf(box, unitContours(shape, (box.width - w) / 2, (box.height - h) / 2, w, h));
}

const mirror = (right: readonly [number, number][]): number[] => {
  const left = right.slice(1, -1).reverse().map(([x, y]): [number, number] => [1 - x, y]);
  return [...right, ...left].flatMap(([x, y]) => [x, y]);
};

const BAT: readonly number[] = mirror([
  [0.5, 0.32], [0.54, 0.14], [0.58, 0.3], [0.66, 0.28], [0.78, 0.16], [0.92, 0.12], [0.99, 0.26],
  [0.92, 0.46], [0.86, 0.38], [0.78, 0.58], [0.72, 0.46], [0.6, 0.74], [0.5, 0.86],
]);

/** A bat with open wings, as an outline filled with slanting lines. Wider than tall: about 2 to 1. */
export function engraveBat(box: Box): Bitmap {
  const out = canvas(box);
  engraveMask(out, placed(box, [BAT], 1.6, 0.96), { pitch: 3, direction: "falling" });
  return out;
}

/** A full moon: a ring, lines on its shaded side, craters, and two streaks of cloud across it. */
export function engraveMoon(box: Box): Bitmap {
  const out = canvas(box);
  const cx = box.width / 2;
  const cy = box.height / 2;
  const r = unit(box) * 0.44;
  const disc = maskOf(box, [contourOf(arcPoints(cx, cy, r, 0, 1, 56))]);
  overlay(out, outlineOf(disc));
  const shade = canvas(box);
  for (let y = 0; y < box.height; y++) {
    for (let x = 0; x < box.width; x++) if (getDot(disc, x, y) === 1 && x - cx + (y - cy) * 0.4 > r * 0.15) setDot(shade, x, y, true);
  }
  overlay(out, hatchOf(shade, { pitch: 3, direction: "rising" }));
  for (const [dx, dy, k] of [[-0.35, -0.2, 0.18], [-0.15, 0.3, 0.12], [0.05, -0.38, 0.08]] as const) {
    arc(out, cx + dx * r, cy + dy * r, Math.max(1.5, r * k));
  }
  for (const k of [0.45, 0.62]) {
    const y = Math.round(cy + r * k);
    const half = Math.sqrt(Math.max(0, r * r - (y - cy) ** 2));
    erase(out, maskOf(box, [[cx - half * 0.7, y - 1, cx + half * 0.7, y - 1, cx + half * 0.7, y + 1, cx - half * 0.7, y + 1]]));
    line(out, cx - half * 0.7, y, cx + half * 0.7, y);
  }
  return out;
}

const ROOSTER: readonly number[] = [
  0.93, 0.3, 0.83, 0.22, 0.79, 0.14, 0.76, 0.2, 0.73, 0.08, 0.69, 0.18, 0.65, 0.07, 0.61, 0.2, 0.56, 0.3, 0.5, 0.4, 0.42, 0.34,
  0.38, 0.12, 0.3, 0.32, 0.22, 0.08, 0.18, 0.34, 0.08, 0.22, 0.14, 0.52, 0.28, 0.72, 0.46, 0.8, 0.6, 0.78, 0.68, 0.64, 0.72, 0.46,
  0.78, 0.5, 0.8, 0.38, 0.84, 0.34,
];

/** Cockcrow: a rooster in front of a rising sun and its rays. */
export function engraveCockcrow(box: Box): Bitmap {
  const out = canvas(box);
  const u = unit(box);
  const cx = box.width / 2;
  const base = box.height - 1;
  const r = u * 0.36;
  for (let i = 0; i < 13; i++) {
    const angle = 2 * Math.PI * (0.5 + 0.03 + (i * 0.44) / 12);
    line(out, cx + r * 1.15 * Math.cos(angle), base + r * 1.15 * Math.sin(angle), cx + u * (i % 2 === 0 ? 0.62 : 0.52) * Math.cos(angle), base + u * (i % 2 === 0 ? 0.62 : 0.52) * Math.sin(angle));
  }
  arc(out, cx, base, r, 0.5, 1);
  const bird = placed(box, [ROOSTER], 1, 0.9);
  engraveMask(out, bird, { pitch: 3, direction: "falling" });
  const h = box.height * 0.9;
  const legX = [cx - h * 0.02, cx + h * 0.1];
  const top = (box.height - h) / 2 + h * 0.79;
  for (const x of legX) {
    line(out, x, top, x, base - 1);
    line(out, x - h * 0.05, base - 1, x + h * 0.05, base - 1);
  }
  return out;
}

export type OmenKind = "raven" | "comet" | "candle" | "storm";
export const OMEN_KINDS: readonly OmenKind[] = ["raven", "comet", "candle", "storm"];

const RAVEN: readonly number[] = [
  0.96, 0.32, 0.84, 0.26, 0.8, 0.14, 0.7, 0.1, 0.62, 0.2, 0.58, 0.38, 0.4, 0.46, 0.2, 0.6, 0.04, 0.8, 0.22, 0.72, 0.4, 0.74, 0.56, 0.74,
  0.66, 0.6, 0.72, 0.4, 0.84, 0.36,
];
const BOLT: readonly number[] = [0.55, 0, 0.2, 0.55, 0.45, 0.55, 0.3, 1, 0.8, 0.4, 0.55, 0.4, 0.75, 0];

/** Omens, in four kinds: a raven on a branch, a comet, a guttering candle, a storm cloud with lightning. */
export function engraveOmens(box: Box, kind: OmenKind): Bitmap {
  const out = canvas(box);
  const next = random(box.seed ?? 1);
  const u = unit(box);
  if (kind === "raven") {
    engraveMask(out, placed(box, [RAVEN], 1.2, 0.8), { pitch: 3, direction: "rising" });
    const y = Math.round(box.height * 0.9);
    polyline(out, [[box.width * 0.2, y], [box.width * 0.5, y - 2], [box.width * 0.8, y + 1]]);
    line(out, box.width * 0.5, y - 2, box.width * 0.58, y - 7);
  } else if (kind === "comet") {
    const hx = box.width * 0.78;
    const hy = box.height * 0.42;
    const r = u * 0.14;
    const head = maskOf(box, [contourOf(arcPoints(hx, hy, r, 0, 1, 32))]);
    engraveMask(out, head, { pitch: 3, direction: "falling" });
    for (let i = -4; i <= 4; i++) {
      const length = box.width * (0.45 - Math.abs(i) * 0.04) * (0.85 + next() * 0.15);
      line(out, hx - r * 1.2, hy + i * r * 0.28, hx - r * 1.2 - length, hy + i * r * 0.28 + i * u * 0.05);
    }
  } else if (kind === "candle") {
    const cx = box.width / 2;
    const w = u * 0.2;
    const top = box.height * 0.42;
    const bottom = box.height - 3;
    const stick = maskOf(box, [[cx - w / 2, top, cx + w / 2, top, cx + w / 2, bottom, cx - w / 2, bottom]]);
    engraveMask(out, stick, { pitch: 3, direction: "vertical" });
    const flame = maskOf(box, [contourOf([...arcPoints(cx, top - u * 0.12, u * 0.09, 0, 0.5, 12), [cx, top - u * 0.42]])]);
    engraveMask(out, flame, { pitch: 3, direction: "horizontal" });
    polyline(out, [[cx - w * 0.75, bottom], [cx + w * 0.75, bottom]]);
    line(out, cx + w / 2, top + 2, cx + w / 2, top + u * 0.14);
    for (const turn of [0.62, 0.7, 0.78, 0.86, 0.94, 0.02, 0.1, 0.18, 0.26, 0.34, 0.42]) {
      const a = 2 * Math.PI * turn;
      if (Math.sin(a) > 0.3) continue;
      line(out, cx + Math.cos(a) * u * 0.2, top - u * 0.15 + Math.sin(a) * u * 0.22, cx + Math.cos(a) * u * 0.27, top - u * 0.15 + Math.sin(a) * u * 0.3);
    }
  } else {
    const cloudH = Math.round(box.height * 0.5);
    const cloudW = Math.min(box.width, Math.round(cloudH * 2.6));
    drawCloud(out, Math.round((box.width - cloudW) / 2), 0, cloudW, cloudH);
    const boltBox = { width: box.width, height: box.height, seed: 1 };
    const h = box.height * 0.5;
    const bolt = maskOf(boltBox, unitContours([BOLT], box.width / 2 - h * 0.25, box.height - h - 1, h * 0.5, h));
    engraveMask(out, bolt, { pitch: 3, direction: "horizontal" });
  }
  return out;
}

const TOMBSTONE = (x: number, y: number, w: number, h: number) => {
  const top = y + w / 2;
  return [...arcPoints(x + w / 2, top, w / 2, 0.5, 1, 14).flat(), x + w, y + h, x, y + h];
};

/** A graveyard: stones with cut-out crosses, a bare tree, a small moon and level ground lines. */
export function engraveGraveyard(box: Box): Bitmap {
  const out = canvas(box);
  const next = random(box.seed ?? 1);
  const u = unit(box);
  const ground = Math.round(box.height * 0.8);
  for (let y = ground, gap = 3; y < box.height; y += gap, gap += 1) line(out, 0, y, box.width - 1, y);
  const moonR = u * 0.13;
  const moon = subtract(
    maskOf(box, [contourOf(arcPoints(box.width * 0.86, box.height * 0.22, moonR, 0, 1, 24))]),
    maskOf(box, [contourOf(arcPoints(box.width * 0.86 + moonR * 0.5, box.height * 0.22 - moonR * 0.2, moonR * 0.85, 0, 1, 24))]),
  );
  engraveMask(out, moon, { pitch: 3, direction: "rising" });
  // The tree: a trunk that forks, with the same rule at every fork.
  const branch = (x: number, y: number, length: number, angle: number, depth: number): void => {
    const x1 = x + Math.cos(angle) * length;
    const y1 = y + Math.sin(angle) * length;
    line(out, x, y, x1, y1);
    if (depth > 0 && length > 3) {
      branch(x1, y1, length * (0.62 + next() * 0.12), angle - 0.45 - next() * 0.2, depth - 1);
      branch(x1, y1, length * (0.62 + next() * 0.12), angle + 0.45 + next() * 0.2, depth - 1);
    }
  };
  branch(box.width * 0.1, ground, box.height * 0.3, -Math.PI / 2 - 0.1, 4);
  const stones = Math.max(2, Math.round(box.width / 90));
  for (let i = 0; i < stones; i++) {
    const w = Math.round(u * (0.17 + (i % 2) * 0.04));
    const h = Math.round(w * (1.3 + (i % 3) * 0.2));
    const x = Math.round(box.width * 0.25 + ((box.width * 0.6) / stones) * i + next() * 6);
    const y = ground + 3 - h;
    const mask = maskOf(box, [TOMBSTONE(x, y, w, h)]);
    engraveMask(out, mask, { pitch: 3, direction: "vertical" });
    // A cross cut into the stone: paper in the lines, with a line round it.
    const cx = x + w / 2;
    const cy = y + w * 0.7;
    const arm = Math.max(2, Math.round(w * 0.22));
    erase(out, maskOf(box, [[cx - 1, cy - arm - 2, cx + 2, cy - arm - 2, cx + 2, cy + arm * 2 + 2, cx - 1, cy + arm * 2 + 2], [cx - arm - 2, cy - 1, cx + arm + 2, cy - 1, cx + arm + 2, cy + 2, cx - arm - 2, cy + 2]]));
    line(out, cx, cy - arm, cx, cy + arm * 2);
    line(out, cx - arm, cy, cx + arm, cy);
  }
  return out;
}

/** A printer's ornament: a small diamond flower between two thin rules, for the space between sections. */
export function engraveOrnament(box: Box): Bitmap {
  const out = canvas(box);
  const cx = Math.floor(box.width / 2);
  const cy = Math.floor(box.height / 2);
  const s = Math.max(2, Math.min(Math.floor(box.height / 2) - 1, Math.round(box.width / 14)));
  const diamond = (k: number): [number, number][] => [[cx, cy - k], [cx + k, cy], [cx, cy + k], [cx - k, cy]];
  polyline(out, diamond(s), true);
  if (s >= 4) polyline(out, diamond(Math.round(s * 0.5)), true);
  for (const side of [-1, 1]) {
    const petal = Math.round(s * 1.7);
    arc(out, cx + side * petal, cy, Math.max(1.5, s * 0.5), 0, 1);
    line(out, cx + side * (petal + s), cy, side < 0 ? 1 : box.width - 2, cy);
    if (box.height >= 9) {
      line(out, cx + side * (petal + s * 2), cy - 2, side < 0 ? Math.round(box.width * 0.12) : Math.round(box.width * 0.88), cy - 2);
      line(out, cx + side * (petal + s * 2), cy + 2, side < 0 ? Math.round(box.width * 0.12) : Math.round(box.width * 0.88), cy + 2);
    }
  }
  return out;
}

export interface CoffinOptions {
  /** A cross inside the coffin, for a ticked item. */
  checked?: boolean;
}

/** A small coffin for a to-do box: two lines round the shape, and a cross inside when ticked. At least 10 by 14 dots. */
export function engraveCoffinBox(box: Box, options: CoffinOptions = {}): Bitmap {
  const out = canvas(box);
  const shape = (inset: number): [number, number][] => {
    const w = box.width - 1 - inset * 2;
    const h = box.height - 1 - inset * 2;
    return [[0.3, 0], [0.7, 0], [1, 0.22], [0.8, 1], [0.2, 1], [0, 0.22]].map(([x, y]) => [inset + x! * w, inset + y! * h]);
  };
  polyline(out, shape(0), true);
  if (box.width >= 14 && box.height >= 20) polyline(out, shape(2), true);
  if (options.checked === true) {
    const cx = box.width / 2;
    const arm = Math.max(1.5, box.width * 0.18);
    line(out, cx, box.height * 0.28, cx, box.height * 0.28 + arm * 3);
    line(out, cx - arm, box.height * 0.28 + arm, cx + arm, box.height * 0.28 + arm);
  }
  return out;
}
