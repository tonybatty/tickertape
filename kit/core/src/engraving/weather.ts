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
  random,
  type Box,
} from "./canvas.js";

// Weather and sky engravings. Each is made only of printed lines one dot thick, never grey, and
// leaves most of its box as paper. Sizes are whatever the Box says; the drawing scales to fit.

const unit = (box: Box): number => Math.min(box.width, box.height);

/** The dots of `mask` at row `from` and below. */
function lowerPart(mask: Bitmap, from: number): Bitmap {
  const out = canvas(mask);
  for (let y = Math.max(0, Math.floor(from)); y < mask.height; y++) {
    for (let x = 0; x < mask.width; x++) if (getDot(mask, x, y) === 1) setDot(out, x, y, true);
  }
  return out;
}

/** The dots of `a` that are not in `b`. */
export function subtract(a: Bitmap, b: Bitmap): Bitmap {
  const out = canvas(a);
  for (let y = 0; y < a.height; y++) {
    for (let x = 0; x < a.width; x++) if (getDot(a, x, y) === 1 && getDot(b, x, y) === 0) setDot(out, x, y, true);
  }
  return out;
}

/** A cloud's shape: three puffs on a base with round ends, in the rectangle (x, y, w, h). */
export function cloudMask(box: Box, x: number, y: number, w: number, h: number): Bitmap {
  const r0 = h * 0.2;
  const bottom = y + h * 0.95;
  const puff = (cx: number, cy: number, r: number) => contourOf(arcPoints(cx, cy, r, 0, 1, 28));
  return maskOf(box, [
    puff(x + w * 0.1 + r0, bottom - r0, r0),
    puff(x + w * 0.9 - r0, bottom - r0, r0),
    [x + w * 0.1 + r0, bottom - 2 * r0, x + w * 0.9 - r0, bottom - 2 * r0, x + w * 0.9 - r0, bottom, x + w * 0.1 + r0, bottom],
    puff(x + w * 0.27, y + h * 0.62, h * 0.3),
    puff(x + w * 0.5, y + h * 0.48, h * 0.44),
    puff(x + w * 0.73, y + h * 0.6, h * 0.32),
  ]);
}

/** A cloud drawn on `target`: an outline, with level lines in its lower part. It hides what is behind it. */
export function drawCloud(target: Bitmap, x: number, y: number, w: number, h: number): void {
  const mask = cloudMask(target, x, y, w, h);
  erase(target, mask);
  overlay(target, outlineOf(mask));
  overlay(target, hatchOf(lowerPart(mask, y + h * 0.58), { pitch: 4, direction: "horizontal" }));
}

/** Fog: rows of broken, drifting dashes, each row a little different. */
export function engraveFog(box: Box): Bitmap {
  const out = canvas(box);
  const next = random(box.seed ?? 1);
  const gap = Math.max(5, Math.round(box.height / 9));
  for (let row = 0; row * gap + 2 < box.height; row++) {
    const baseY = 2 + row * gap;
    const wave = 1 + next() * 1.5;
    const phase = next() * 6;
    let x = Math.floor(next() * box.width * 0.2);
    while (x < box.width) {
      const length = Math.max(4, Math.round(box.width * (0.06 + next() * 0.2)));
      const end = Math.min(box.width - 1, x + length);
      for (let i = x; i <= end; i++) setDot(out, i, Math.round(baseY + wave * Math.sin(phase + i / (box.width / 9))), true);
      x = end + Math.max(4, Math.round(box.width * (0.03 + next() * 0.09)));
    }
  }
  return out;
}

/** Rain: a cloud over slanting strokes that start in rows, each a little out of line. */
export function engraveRain(box: Box): Bitmap {
  const out = canvas(box);
  const next = random(box.seed ?? 1);
  const cloudHeight = Math.round(box.height * 0.42);
  const cloudWidth = Math.min(box.width, Math.round(cloudHeight * 2.8));
  const cloudLeft = Math.round((box.width - cloudWidth) / 2);
  drawCloud(out, cloudLeft, 0, cloudWidth, cloudHeight);
  const stroke = Math.max(4, Math.round(box.height * 0.12));
  const across = Math.max(8, Math.round(stroke * 1.4));
  const down = Math.max(7, Math.round(stroke * 1.5));
  // The rain falls under the cloud only. The cloud's outline is narrower than its box, so read where its ink really is.
  let inkLeft = box.width;
  let inkRight = -1;
  for (let y = 0; y < cloudHeight; y++) {
    for (let x = 0; x < box.width; x++) {
      if (getDot(out, x, y)) {
        inkLeft = Math.min(inkLeft, x);
        inkRight = Math.max(inkRight, x);
      }
    }
  }
  // A stroke starts at x, runs to 0.3 strokes left of x at its foot and 0.4 strokes right of x at its head.
  const from = inkLeft + Math.ceil(stroke * 0.3);
  const to = inkRight - Math.ceil(stroke * 0.4);
  for (let y = cloudHeight + 2, row = 0; y + stroke < box.height; y += down, row++) {
    for (let x = from + (row % 2) * Math.round(across / 2); x <= to; x += across) {
      const jitter = Math.round(next() * 3);
      line(out, x + stroke * 0.4, y + jitter, x - stroke * 0.3, y + jitter + stroke);
    }
  }
  return out;
}

/** Cloud: one large cloud with a smaller one behind and a few level streaks under it. */
export function engraveCloud(box: Box): Bitmap {
  const out = canvas(box);
  const h = Math.round(box.height * 0.62);
  const w = Math.min(Math.round(box.width * 0.78), Math.round(h * 3));
  drawCloud(out, Math.round(box.width * 0.04), Math.round(box.height * 0.05), Math.round(w * 0.55), Math.round(h * 0.6));
  drawCloud(out, Math.round(box.width * 0.2), Math.round(box.height * 0.28), w, h);
  const streak = Math.round(box.height * 0.2);
  for (let i = 0; i < 2; i++) {
    const y = box.height - 1 - streak + i * Math.max(3, Math.round(streak / 2));
    const from = Math.round(box.width * (0.22 + i * 0.12));
    line(out, from, y, Math.round(box.width * (0.8 - i * 0.18)), y);
  }
  return out;
}

/** Rays round a centre: alternate long and short, from `inner` out. `from` and `to` are in turns. */
function rays(target: Bitmap, cx: number, cy: number, inner: number, long: number, short: number, count: number, from: number, to: number): void {
  for (let i = 0; i < count; i++) {
    const turn = count === 1 ? from : from + ((to - from) * i) / (count - 1);
    const reach = i % 2 === 0 ? long : short;
    const angle = 2 * Math.PI * turn;
    line(target, cx + inner * Math.cos(angle), cy + inner * Math.sin(angle), cx + reach * Math.cos(angle), cy + reach * Math.sin(angle));
  }
}

/** Sun: a disc of level lines inside two rings, with rays of two lengths. */
export function engraveSun(box: Box): Bitmap {
  const out = canvas(box);
  const cx = box.width / 2;
  const cy = box.height / 2;
  const r = unit(box) * 0.26;
  const disc = maskOf(box, [contourOf(arcPoints(cx, cy, r, 0, 1, 48))]);
  overlay(out, outlineOf(disc));
  overlay(out, hatchOf(disc, { pitch: 4, direction: "horizontal" }));
  arc(out, cx, cy, r * 1.18);
  rays(out, cx, cy, r * 1.32, unit(box) * 0.48, unit(box) * 0.4, 20, 0, 0.95);
  return out;
}

/** The moon as a crescent, with the unlit part left blank. */
function crescent(box: Box, cx: number, cy: number, r: number): Bitmap {
  const full = maskOf(box, [contourOf(arcPoints(cx, cy, r, 0, 1, 48))]);
  const bite = maskOf(box, [contourOf(arcPoints(cx + r * 0.5, cy - r * 0.15, r * 0.88, 0, 1, 48))]);
  return subtract(full, bite);
}

/** Night sky: a crescent moon of slanting lines among small stars. */
export function engraveNightSky(box: Box): Bitmap {
  const out = canvas(box);
  const next = random(box.seed ?? 1);
  const r = unit(box) * 0.3;
  const cx = box.width * 0.66;
  const cy = box.height * 0.5;
  const star = Math.max(2, Math.round(unit(box) * 0.05));
  const count = Math.max(5, Math.round(box.width / 40));
  for (let i = 0; i < count; i++) {
    const x = Math.round(star + 1 + next() * (box.width - 2 * star - 2));
    const y = Math.round(star + 1 + next() * (box.height - 2 * star - 2));
    const size = i % 3 === 0 ? star : Math.max(1, star - 1);
    line(out, x - size, y, x + size, y);
    line(out, x, y - size, x, y + size);
  }
  const moon = crescent(box, cx, cy, r);
  engraveMask(out, moon, { pitch: 3, direction: "rising" });
  return out;
}

/** The sun on the horizon and ground lines under it. `sunk` is how much of the sun is below the line, 0 to 1. */
function horizonScene(box: Box, sunk: number, streaks: boolean): Bitmap {
  const out = canvas(box);
  const horizon = Math.round(box.height * 0.66);
  const r = unit(box) * 0.3;
  const cx = box.width / 2;
  const cy = horizon + r * sunk;
  const disc = maskOf(box, [contourOf(arcPoints(cx, cy, r, 0, 1, 48))]);
  const above = canvas(box);
  for (let y = 0; y < horizon; y++) for (let x = 0; x < box.width; x++) if (getDot(disc, x, y) === 1) setDot(above, x, y, true);
  overlay(out, outlineOf(above));
  overlay(out, hatchOf(above, { pitch: 4, direction: "horizontal" }));
  if (streaks) {
    // Gaps in the sun, wider towards the bottom, as the sun slips behind the ground.
    for (let y = horizon - 3, gap = 3; y > horizon - r * (1 - sunk); y -= gap + 3, gap += 1) {
      for (let x = 0; x < box.width; x++) if (getDot(above, x, y) === 1 && getDot(above, x, y - 1) === 1) setDot(out, x, y, false);
    }
  }
  rays(out, cx, cy, r * 1.2, unit(box) * (streaks ? 0.46 : 0.58), unit(box) * (streaks ? 0.4 : 0.44), streaks ? 9 : 11, 0.5 + 0.04, 1 - 0.04);
  for (let y = horizon, gap = 4; y < box.height; y += gap, gap += 1) {
    const inset = Math.round((y - horizon) * 0.3);
    line(out, inset, y, box.width - 1 - inset, y);
    if (streaks && y + 2 < box.height) {
      // Short bright dashes of the sun's reflection.
      line(out, Math.round(cx - r * 0.5 + (y % 5)), y + 2, Math.round(cx + r * 0.4 - (y % 7)), y + 2);
    }
  }
  return out;
}

/** Sunrise: half a sun on the horizon, long rays, and level ground lines that spread as they come near. */
export function engraveSunrise(box: Box): Bitmap {
  return horizonScene(box, 0, false);
}

/** Sunset: a sun sinking behind the ground, cut by gaps, with its reflection in dashes below. */
export function engraveSunset(box: Box): Bitmap {
  return horizonScene(box, 0.35, true);
}
