// Pictures drawn in code: 1-bit line art at 203 dpi (8 dots per mm). No outside art is used, so no licences are involved.
import { SPLEEN, SMALL_H, SMALL_W, canvas, drawBdf, drawSmall, ink, dot, mk, fillRect, type Bmp } from "./lib.js";

// ---- brushes ------------------------------------------------------------------------------------

export function disc(b: Bmp, cx: number, cy: number, r: number, on = true): void {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) ink(b, x, y, on);
}
export function line(b: Bmp, x0: number, y0: number, x1: number, y1: number, t = 2): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) disc(b, x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, (t - 1) / 2 + 0.2);
}
export function ring(b: Bmp, cx: number, cy: number, r: number, t = 2, upperOnly = false): void {
  for (let y = Math.floor(cy - r - t); y <= Math.ceil(cy + r + t); y++) {
    if (upperOnly && y > cy) continue;
    for (let x = Math.floor(cx - r - t); x <= Math.ceil(cx + r + t); x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= r && d > r - t) ink(b, x, y);
    }
  }
}

/** The edge of a mask, `t` dots thick, drawn inside the mask. */
export function outline(b: Bmp, mask: Uint8Array, w: number, h: number, t: number, ox = 0, oy = 0): void {
  let eroded = mask;
  for (let i = 0; i < t; i++) {
    const next = new Uint8Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!eroded[y * w + x]) continue;
        const up = y > 0 ? eroded[(y - 1) * w + x] : 0;
        const dn = y < h - 1 ? eroded[(y + 1) * w + x] : 0;
        const lf = x > 0 ? eroded[y * w + x - 1] : 0;
        const rt = x < w - 1 ? eroded[y * w + x + 1] : 0;
        next[y * w + x] = up && dn && lf && rt ? 1 : 0;
      }
    eroded = next;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x] && !eroded[y * w + x]) ink(b, ox + x, oy + y);
}
const maskDisc = (m: Uint8Array, w: number, h: number, cx: number, cy: number, r: number): void => {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) m[y * w + x] = 1;
};

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- weather ------------------------------------------------------------------------------------

/** A drizzle cloud: outlined cloud, short slanted rain strokes below. 144 by 112. */
export function drizzleCloud(): Bmp {
  const w = 144;
  const h = 112;
  const m = new Uint8Array(w * h);
  maskDisc(m, w, h, 40, 52, 26);
  maskDisc(m, w, h, 72, 38, 32);
  maskDisc(m, w, h, 106, 50, 26);
  maskDisc(m, w, h, 124, 62, 16);
  maskDisc(m, w, h, 22, 64, 14);
  for (let y = 52; y < 78; y++) for (let x = 22; x < 124; x++) m[y * w + x] = 1;
  const b = mk(w, h);
  outline(b, m, w, h, 4);
  const strokes: [number, number][] = [[34, 88], [56, 92], [78, 88], [100, 92], [45, 100], [67, 104], [89, 100]];
  for (const [x, y] of strokes) line(b, x, y, x - 8, y + 14, 3);
  return b;
}

// ---- moon ---------------------------------------------------------------------------------------

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
/** The moon at `ageDays` of 29.53. The lit part is paper, the dark part is a stipple, so the shape reads at a glance. */
export function moonDisc(ageDays: number, d: number): Bmp {
  const r = d / 2;
  const theta = (2 * Math.PI * ageDays) / 29.530588853;
  const k = Math.cos(theta);
  const waxing = ageDays < 29.530588853 / 2;
  const b = mk(d + 4, d + 4);
  const c = r + 2;
  for (let y = 0; y < d + 4; y++)
    for (let x = 0; x < d + 4; x++) {
      const dx = (x - c + 0.5) / r;
      const dy = (y - c + 0.5) / r;
      if (dx * dx + dy * dy > 1) continue;
      const wd = Math.sqrt(1 - dy * dy);
      const lit = waxing ? dx > k * wd : dx < -k * wd;
      // About 40 per cent stipple on the dark side.
      if (!lit && BAYER4[y % 4]![x % 4]! < 6) ink(b, x, y);
    }
  ring(b, c, c, r + 1, 2);
  return b;
}

// ---- sun ----------------------------------------------------------------------------------------

/** Sunrise, sunset and daylight on a horizon line with the sun's path as a dotted arc. Times are set in the kit's body face. */
export function sunArc(width: number, rise: string, set: string, daylight: string): Bmp {
  const R = Math.min(Math.floor((width - 120) / 2), 92);
  const hz = R + 22;
  const h = hz + 8 + SPLEEN.s12.h + 6 + SMALL_H;
  const b = mk(width, h);
  const cx = Math.floor(width / 2);
  // Horizon.
  fillRect(b, 6, hz, width - 12, 2, true);
  // The arc, dotted.
  for (let a = 180; a >= 0; a -= 6) {
    const rad = (a * Math.PI) / 180;
    disc(b, cx + Math.cos(rad) * R, hz - Math.sin(rad) * R, 1.6);
  }
  // Ends of the arc.
  disc(b, cx - R, hz, 5);
  disc(b, cx + R, hz, 5);
  // The sun at noon: a disc with eight rays.
  const sy = hz - R;
  disc(b, cx, sy, 9);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    line(b, cx + Math.cos(a) * 14, sy + Math.sin(a) * 14, cx + Math.cos(a) * 21, sy + Math.sin(a) * 21, 2);
  }
  // Labels.
  const ty = hz + 8;
  const rw = rise.length * SPLEEN.s12.w;
  drawBdf(b, SPLEEN.s12, Math.max(0, cx - R - Math.floor(rw / 2)), ty, rise);
  drawBdf(b, SPLEEN.s12, Math.min(width - rw, cx + R - Math.floor(rw / 2)), ty, set);
  drawSmall(b, cx - Math.floor((daylight.length * SMALL_W) / 2), ty + 4, daylight);
  drawSmall(b, Math.max(0, cx - R - Math.floor((6 * SMALL_W) / 2)), ty + SPLEEN.s12.h + 4, "SUNRISE");
  drawSmall(b, Math.min(width - 6 * SMALL_W, cx + R - Math.floor((6 * SMALL_W) / 2)), ty + SPLEEN.s12.h + 4, "SUNSET");
  return b;
}

// ---- trees and ghosts ----------------------------------------------------------------------------

function blossom(b: Bmp, x: number, y: number): void {
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    ring(b, x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.4, 1.6);
  }
  disc(b, x, y, 1.4);
}
/** A cherry tree in blossom, with a few petals falling. */
export function cherryTree(w = 216, h = 136, seed = 16): Bmp {
  const b = mk(w, h);
  const rand = rng(seed);
  const flowers: [number, number][] = [];
  const grow = (x: number, y: number, ang: number, len: number, t: number, depth: number): void => {
    const x1 = x + Math.cos(ang) * len;
    const y1 = y - Math.sin(ang) * len;
    line(b, x, y, x1, y1, Math.max(2, t));
    if (depth >= 4 && depth <= 5) flowers.push([x1, y1]);
    if (depth === 0) {
      flowers.push([x1, y1]);
      return;
    }
    const spread = 0.5 + rand() * 0.35;
    grow(x1, y1, ang + spread, len * (0.72 + rand() * 0.08), t * 0.68, depth - 1);
    grow(x1, y1, ang - spread * 0.9, len * (0.7 + rand() * 0.1), t * 0.68, depth - 1);
    if (depth > 3 && rand() > 0.4) grow(x1, y1, ang + (rand() - 0.5) * 0.3, len * 0.6, t * 0.55, depth - 2);
  };
  // Ground.
  fillRect(b, 4, h - 6, w - 8, 2, true);
  for (let x = 14; x < w - 10; x += 17) line(b, x, h - 6, x + 3, h - 12, 2);
  grow(Math.floor(w * 0.46), h - 6, Math.PI / 2 - 0.12, 30, 9, 5);
  const placed: [number, number][] = [];
  for (const [fx, fy] of flowers) {
    if (placed.some(([px, py]) => Math.hypot(px - fx, py - fy) < 10)) continue;
    placed.push([fx, fy]);
    blossom(b, fx, fy);
  }
  // Petals on the way down.
  for (let i = 0; i < 7; i++) disc(b, 12 + rand() * (w - 24), 20 + rand() * (h - 50), 1.6);
  return b;
}

/** A sheet ghost, outlined, with two eyes and a mouth. */
export function ghost(w = 64, h = 80, t = 3): Bmp {
  const m = new Uint8Array(w * h);
  const r = w / 2;
  maskDisc(m, w, h, r, r, r - 0.5);
  for (let y = Math.floor(r); y < h - 8; y++) for (let x = 0; x < w; x++) m[y * w + x] = 1;
  // A scalloped hem: three bites out of the bottom.
  const bites = 3;
  const bw = w / bites;
  for (let i = 0; i < bites; i++) {
    const cx = bw * i + bw / 2;
    for (let y = h - 14; y < h; y++)
      for (let x = Math.floor(bw * i); x < bw * (i + 1); x++) {
        const inBite = (x - cx) ** 2 / (bw / 2) ** 2 + (y - (h - 1)) ** 2 / 14 ** 2 <= 1;
        m[y * w + x] = inBite ? 0 : m[y * w + x]!;
      }
    // The feet between bites stay.
  }
  const b = mk(w, h);
  outline(b, m, w, h, t);
  disc(b, w * 0.35, h * 0.38, Math.max(2.5, w / 14));
  disc(b, w * 0.65, h * 0.38, Math.max(2.5, w / 14));
  ring(b, w / 2, h * 0.58, Math.max(4, w / 11), Math.max(2, t - 1));
  return b;
}

// ---- ornaments ----------------------------------------------------------------------------------

/** A thin rule with a diamond in the middle and a dot at each side of it. */
export function diamondRule(width: number): Bmp {
  const h = 21;
  const b = mk(width, h);
  const cy = 10;
  const cx = Math.floor(width / 2);
  const gapHalf = 22;
  fillRect(b, 0, cy, cx - gapHalf, 1, true);
  fillRect(b, cx + gapHalf, cy, width - cx - gapHalf, 1, true);
  for (let dy = -9; dy <= 9; dy++) {
    const half = 9 - Math.abs(dy);
    if (Math.abs(dy) === 9 - half) {
      ink(b, cx - half, cy + dy);
      ink(b, cx + half, cy + dy);
    }
  }
  disc(b, cx - 15, cy, 2);
  disc(b, cx + 15, cy, 2);
  disc(b, cx, cy, 2.6);
  return b;
}
/** A row of scallops, like a lace edge. */
export function scallop(width: number, r = 8): Bmp {
  const b = mk(width, r + 6);
  const n = Math.floor(width / (2 * r));
  const left = Math.floor((width - n * 2 * r) / 2);
  for (let i = 0; i < n; i++) ring(b, left + r + i * 2 * r, 2, r, 2);
  for (let i = 0; i < n; i++) disc(b, left + r + i * 2 * r, r - 1, 1.5);
  return b;
}
/** Two rules with a small ghost between them. */
export function ghostRule(width: number): Bmp {
  const g = ghost(28, 36, 2);
  const b = mk(width, g.height + 6);
  const cx = Math.floor(width / 2);
  const cy = Math.floor(b.height / 2);
  fillRect(b, 0, cy, cx - 26, 1, true);
  fillRect(b, cx + 26, cy, width - cx - 26, 1, true);
  for (let y = 0; y < g.height; y++) for (let x = 0; x < g.width; x++) if (dot(g, x, y)) ink(b, cx - 14 + x, 3 + y);
  return b;
}
/** Pennants hanging from a string, for the top of a paper. */
export function bunting(width: number): Bmp {
  const b = mk(width, 40);
  const n = Math.floor(width / 32);
  const left = Math.floor((width - n * 32) / 2);
  fillRect(b, 0, 3, width, 2, true);
  for (let i = 0; i < n; i++) {
    const x0 = left + i * 32 + 3;
    for (let y = 0; y < 30; y++) {
      const half = Math.round(13 * (1 - y / 30));
      const cx = x0 + 13;
      if (i % 2 === 0) fillRect(b, cx - half, 5 + y, half * 2 + 1, 1, true);
      else {
        ink(b, cx - half, 5 + y);
        ink(b, cx + half, 5 + y);
        if (y === 0) fillRect(b, cx - 13, 5, 27, 1, true);
        if (y === 29) ink(b, cx, 5 + y);
      }
    }
  }
  return b;
}
/** A double rule: thick over thin. */
export function doubleRule(width: number): Bmp {
  const b = mk(width, 9);
  fillRect(b, 0, 0, width, 3, true);
  fillRect(b, 0, 6, width, 1, true);
  return b;
}

// ---- headings -----------------------------------------------------------------------------------

/**
 * A section heading. A short label is knocked out of a black tab (never longer than 20 mm), with a rule running
 * from the tab to the edge. A longer label is set in an outlined box instead, so the black stays under 20 mm.
 */
export function tabHeading(width: number, label: string): Bmp {
  const text = label.toUpperCase();
  const tw = Array.from(text).length * SMALL_W + 16;
  const b = mk(width, SMALL_H + 9);
  if (tw <= 150) {
    fillRect(b, 0, 0, tw, SMALL_H + 7, true);
    drawSmall(b, 8, 3, text, false);
    fillRect(b, tw, SMALL_H + 5, width - tw, 2, true);
  } else {
    fillRect(b, 0, 0, tw, 2, true);
    fillRect(b, 0, SMALL_H + 5, width, 2, true);
    fillRect(b, 0, 0, 2, SMALL_H + 7, true);
    fillRect(b, tw - 2, 0, 2, SMALL_H + 7, true);
    drawSmall(b, 8, 3, text);
  }
  return b;
}
/** A heading in Spleen 16 by 32 over a double rule. */
export function bigHeading(width: number, label: string): Bmp {
  const b = mk(width, SPLEEN.s16.h + 6 + 9);
  drawBdf(b, SPLEEN.s16, 0, 0, label);
  fillRect(b, 0, SPLEEN.s16.h + 4, width, 3, true);
  fillRect(b, 0, SPLEEN.s16.h + 10, width, 1, true);
  return b;
}

export { canvas };
