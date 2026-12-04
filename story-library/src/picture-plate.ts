// Turns a picture's brightness values into a plate: black line dots, no grey. Pure: no file, network or clock,
// so the same picture and settings always give the same dots. Only `scripts/pictures.ts` reads or writes files.

/** Plate widths in dots: 94 percent of the 576 dot head (80 mm paper) and 92 percent of the 384 dot head (58 mm paper). */
export const PLATE_WIDTHS = { 80: 544, 58: 352 } as const;
export type PlateWidth = keyof typeof PLATE_WIDTHS;

/** A plate is no taller than this many times its width. */
export const MAX_ASPECT = 1.25;
/** The most ink a plate may have, as a share of all its dots. */
export const MAX_INK_SHARE = 0.35;
/** A band is near-solid when more than this share of each column of it is ink. */
export const BAND_FRACTION = 0.85;
/** A near-solid band this long, in millimetres, is over the limit. */
export const BAND_MM = 20;
const BAND_ROWS = 8;
const DOTS_PER_MM = 8;

/** Distance between two lines of the screen, measured along a row. At 45 degrees the lines are 4.2 dots apart. */
const PERIOD = 6;
/** The thickest a line gets, as a share of the period. A little paper always shows between lines. */
const MAX_THICKNESS = 0.85;
/** Each lightening step raises the gamma of the tone by this much. */
const LIGHTEN_STEP = 0.3;
export const MAX_LIGHTEN_STEPS = 30;

/** 58 mm plates only (spec real-paper, Requirement 6): lines 7 dots apart instead of 6, so more paper shows between them. */
export const PLATE_58_PERIOD = 7;
/** 58 mm plates only: lightening steps every plate starts from, on top of its own treatment. */
export const PLATE_58_LIGHTEN = 7;
/** The most ink a 58 mm plate may have, as a share of all its dots. The 80 mm limit stays `MAX_INK_SHARE`. */
export const MAX_INK_SHARE_58 = 0.24;
/** The thickest a line gets on a 58 mm plate, as a share of the period, so the darkest parts still show paper between lines. */
export const PLATE_58_THICKNESS = 0.65;

export interface Grey {
  width: number;
  height: number;
  /** Brightness 0 (black) to 255 (white), row by row. */
  luma: Uint8Array;
}

/** A 1-bit picture: one byte per dot, 1 is ink. The script packs it into a PNG. */
export interface Dots {
  width: number;
  height: number;
  ink: Uint8Array;
}

export interface Plate {
  dots: Dots;
  /** How many lightening steps were needed. 0 when the picture needed none. */
  lightened: number;
  /** Share of dots that are ink, 0 to 1. */
  inkShare: number;
  inkLimitMet: boolean;
}

/** Cuts a picture to `MAX_ASPECT` times its width in height, from the centre. A shorter picture is returned as it is. */
export function cropToAspect(grey: Grey): Grey {
  const wanted = Math.floor(grey.width * MAX_ASPECT);
  if (grey.height <= wanted) return grey;
  const top = Math.floor((grey.height - wanted) / 2);
  return { width: grey.width, height: wanted, luma: grey.luma.slice(top * grey.width, (top + wanted) * grey.width) };
}

/** Area-averages values along one axis to `to` cells. Every source cell counts by the share of it inside the output cell. */
function shrinkAxis(values: Float64Array, length: number, lines: number, to: number, vertical: boolean): Float64Array {
  const out = new Float64Array(vertical ? lines * to : to * lines);
  const scale = length / to;
  for (let i = 0; i < to; i += 1) {
    const start = i * scale;
    const end = start + scale;
    for (let line = 0; line < lines; line += 1) {
      let sum = 0;
      for (let j = Math.floor(start); j < Math.ceil(end) && j < length; j += 1) {
        const overlap = Math.min(end, j + 1) - Math.max(start, j);
        if (overlap > 0) sum += overlap * (vertical ? values[j * lines + line]! : values[line * length + j]!);
      }
      const value = sum / scale;
      if (vertical) out[i * lines + line] = value;
      else out[line * to + i] = value;
    }
  }
  return out;
}

/** The tone of each dot of a `width` dot wide plate, 0 (paper) to 1 (black), after stretching the levels. */
export function toneOf(grey: Grey, width: number): { width: number; height: number; tone: Float64Array } {
  const cropped = cropToAspect(grey);
  const height = Math.max(1, Math.round((width * cropped.height) / cropped.width));
  const source = Float64Array.from(cropped.luma);
  // A source smaller than the plate is enlarged by repeating cells, then averaged as before.
  const across = cropped.width >= width ? shrinkAxis(source, cropped.width, cropped.height, width, false) : stretch(source, cropped.width, cropped.height, width, false);
  const values = cropped.height >= height ? shrinkAxis(across, cropped.height, width, height, true) : stretch(across, cropped.height, width, height, true);

  const sorted = Float64Array.from(values).sort();
  const at = (share: number): number => sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))]!;
  // A picture with almost no range (under 8 levels) is not stretched: stretching would turn it black.
  const stretched = at(0.99) - at(0.01) >= 8;
  const black = stretched ? at(0.01) : 0;
  const white = stretched ? at(0.99) : 255;
  const tone = new Float64Array(values.length);
  for (let i = 0; i < values.length; i += 1) tone[i] = Math.min(1, Math.max(0, 1 - (values[i]! - black) / (white - black)));
  return { width, height, tone };
}

function stretch(values: Float64Array, length: number, lines: number, to: number, vertical: boolean): Float64Array {
  const out = new Float64Array(vertical ? lines * to : to * lines);
  for (let i = 0; i < to; i += 1) {
    const j = Math.min(length - 1, Math.floor(((2 * i + 1) * length) / (2 * to)));
    for (let line = 0; line < lines; line += 1) {
      if (vertical) out[i * lines + line] = values[j * lines + line]!;
      else out[line * to + i] = values[line * length + j]!;
    }
  }
  return out;
}

/** The line screen: lines at 45 degrees, thicker where the tone is darker. `lighten` raises the gamma of the tone. */
export function lineScreen(tone: Float64Array, width: number, height: number, lighten: number, period = PERIOD, maxThickness = MAX_THICKNESS): Dots {
  const ink = new Uint8Array(width * height);
  const gamma = 1 + LIGHTEN_STEP * lighten;
  // Along a line, a repeating offset makes the thickness change by less than a whole dot, so tones between two widths show.
  const wobble = [-0.375, 0.125, -0.125, 0.375];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const t = Math.min(maxThickness, tone[y * width + x]! ** gamma);
      const across = (x + y) % period;
      const fromCentre = Math.abs(across + 0.5 - period / 2);
      const along = (((x - y) % 4) + 4) % 4;
      if (fromCentre < (t * period) / 2 + wobble[along]! * (t > 0 ? 1 : 0)) ink[y * width + x] = 1;
    }
  }
  return { width, height, ink };
}

export function inkShareOf(dots: Dots): number {
  let ink = 0;
  for (const dot of dots.ink) ink += dot;
  return ink / (dots.width * dots.height);
}

/** The top left of a near-solid band of ink `BAND_MM` or longer, or `undefined`. The same rule as the kit's test helper `findInkBand`. */
export function findInkBand(dots: Dots): { x: number; y: number } | undefined {
  const { width, height } = dots;
  const length = BAND_MM * DOTS_PER_MM;
  if (height < BAND_ROWS) return undefined;
  const counts = new Array<number>(width).fill(0);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      counts[x]! += dots.ink[y * width + x]!;
      if (y >= BAND_ROWS) counts[x]! -= dots.ink[(y - BAND_ROWS) * width + x]!;
    }
    if (y < BAND_ROWS - 1) continue;
    let runStart = -1;
    for (let x = 0; x <= width; x += 1) {
      const dark = x < width && counts[x]! > BAND_FRACTION * BAND_ROWS;
      if (dark && runStart < 0) runStart = x;
      if (!dark && runStart >= 0) {
        if (x - runStart >= length) return { x: runStart, y: y - BAND_ROWS + 1 };
        runStart = -1;
      }
    }
  }
  return undefined;
}

/** A 4 by 4 block is near-black when at least this many of its 16 dots are ink. */
export const NEAR_BLACK_DOTS = 12;

/** The share of 4 by 4 dot blocks that are near-black. A plate with many of these is a dark smear at 58 mm, not a picture. */
export function blackBlockShare(dots: Dots): number {
  let black = 0;
  let blocks = 0;
  for (let y = 0; y + 4 <= dots.height; y += 4) {
    for (let x = 0; x + 4 <= dots.width; x += 4) {
      blocks += 1;
      let sum = 0;
      for (let j = 0; j < 4; j += 1) for (let i = 0; i < 4; i += 1) sum += dots.ink[(y + j) * dots.width + x + i]!;
      if (sum >= NEAR_BLACK_DOTS) black += 1;
    }
  }
  return blocks === 0 ? 0 : black / blocks;
}

/** The spread (standard deviation) of the ink share of 8 by 8 dot blocks. A low spread is a flat grey plate: no light, no dark, nothing to read. */
export function blockContrast(dots: Dots): number {
  const shares: number[] = [];
  for (let y = 0; y + 8 <= dots.height; y += 8) {
    for (let x = 0; x + 8 <= dots.width; x += 8) {
      let sum = 0;
      for (let j = 0; j < 8; j += 1) for (let i = 0; i < 8; i += 1) sum += dots.ink[(y + j) * dots.width + x + i]!;
      shares.push(sum / 64);
    }
  }
  if (shares.length === 0) return 0;
  const mean = shares.reduce((a, b) => a + b, 0) / shares.length;
  return Math.sqrt(shares.reduce((a, b) => a + (b - mean) ** 2, 0) / shares.length);
}

/** The ink share of the darkest band of 2 mm (16 rows) across the full plate width, 0 to 1. */
export function darkestBand(dots: Dots): number {
  const rows = 16;
  if (dots.height < rows) return inkShareOf(dots);
  const row = new Array<number>(dots.height).fill(0);
  for (let y = 0; y < dots.height; y += 1) for (let x = 0; x < dots.width; x += 1) row[y]! += dots.ink[y * dots.width + x]!;
  let sum = 0;
  let best = 0;
  for (let y = 0; y < dots.height; y += 1) {
    sum += row[y]!;
    if (y >= rows) sum -= row[y - rows]!;
    if (y >= rows - 1) best = Math.max(best, sum);
  }
  return best / (rows * dots.width);
}

/** True when the dots are inside the ink limit. */
export function insideInkLimit(dots: Dots, maxInk = MAX_INK_SHARE): boolean {
  return inkShareOf(dots) <= maxInk && findInkBand(dots) === undefined;
}

/** Changes for one plate that would otherwise be muddy at its width. All are optional. */
export interface Treatment {
  /** Fractions of the picture to cut from each side before anything else, 0 to 0.4. Takes off a printed frame or a margin. */
  crop?: { left: number; top: number; right: number; bottom: number };
  /** How much local contrast to add, 0 for none. The tone gets this times its difference from the local average added back. */
  sharpen?: number;
  /** Lightening steps to start from, so a dark picture begins pale. */
  lighten?: number;
  /** Distance between two lines of the screen, in dots. Default 6. */
  period?: number;
  /** The most ink the plate may have, as a share of its dots. Default `MAX_INK_SHARE`. */
  maxInk?: number;
  /** The thickest a line gets, as a share of the period. Default 0.85. */
  maxThickness?: number;
}

/** Cuts the fractions of `crop` off the picture. */
export function cropBy(grey: Grey, crop: NonNullable<Treatment["crop"]>): Grey {
  const left = Math.floor(grey.width * crop.left);
  const right = grey.width - Math.floor(grey.width * crop.right);
  const top = Math.floor(grey.height * crop.top);
  const bottom = grey.height - Math.floor(grey.height * crop.bottom);
  const width = right - left;
  const height = bottom - top;
  const luma = new Uint8Array(width * height);
  for (let y = 0; y < height; y += 1) luma.set(grey.luma.subarray((top + y) * grey.width + left, (top + y) * grey.width + left + width), y * width);
  return { width, height, luma };
}

/** Radius in dots of the local average used by `sharpenTone`. About 1.5 mm: wider than a line, narrower than a face. */
const SHARPEN_RADIUS = 12;

/** Adds back `amount` times the difference between each tone and the average of the dots round it. Stays within 0 to 1. */
export function sharpenTone(tone: Float64Array, width: number, height: number, amount: number): Float64Array {
  const r = SHARPEN_RADIUS;
  const stride = width + 1;
  // Integral image, so each local average costs four reads.
  const sum = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y += 1) {
    let row = 0;
    for (let x = 0; x < width; x += 1) {
      row += tone[y * width + x]!;
      sum[(y + 1) * stride + x + 1] = sum[y * stride + x + 1]! + row;
    }
  }
  const out = new Float64Array(tone.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const x0 = Math.max(0, x - r);
      const x1 = Math.min(width, x + r + 1);
      const y0 = Math.max(0, y - r);
      const y1 = Math.min(height, y + r + 1);
      const mean = (sum[y1 * stride + x1]! - sum[y0 * stride + x1]! - sum[y1 * stride + x0]! + sum[y0 * stride + x0]!) / ((x1 - x0) * (y1 - y0));
      const t = tone[y * width + x]!;
      out[y * width + x] = Math.min(1, Math.max(0, t + amount * (t - mean)));
    }
  }
  return out;
}

/** Makes the plate for one paper width. It lightens the picture a step at a time until the plate is inside the ink limit. */
export function makePlate(grey: Grey, width: number, treatment: Treatment = {}): Plate {
  const toned = toneOf(treatment.crop ? cropBy(grey, treatment.crop) : grey, width);
  const height = toned.height;
  const tone = treatment.sharpen ? sharpenTone(toned.tone, width, height, treatment.sharpen) : toned.tone;
  const period = treatment.period ?? PERIOD;
  let steps = treatment.lighten ?? 0;
  let dots = lineScreen(tone, width, height, steps, period, treatment.maxThickness);
  while (!insideInkLimit(dots, treatment.maxInk) && steps < MAX_LIGHTEN_STEPS) {
    steps += 1;
    dots = lineScreen(tone, width, height, steps, period, treatment.maxThickness);
  }
  return { dots, lightened: steps, inkShare: inkShareOf(dots), inkLimitMet: insideInkLimit(dots, treatment.maxInk) };
}
