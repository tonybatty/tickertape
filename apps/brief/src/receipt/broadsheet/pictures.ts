import {
  createBitmap,
  getDot,
  setDot,
  engraveBat,
  engraveCloud,
  engraveCockcrow,
  engraveFog,
  engraveGraveyard,
  engraveLettering,
  engraveMoon,
  engraveNightSky,
  engraveOmens,
  engraveOrnament,
  engraveRain,
  engraveSun,
  engraveSunrise,
  engraveSunset,
  inkReport,
  layout,
  measureType,
  render,
  typeBitmap,
  type Bitmap,
  type DeviceProfile,
  type OmenKind,
  type ReceiptDocument,
} from "@tickertape/core";
import { CURRENT_VERSION } from "@tickertape/core";
import { CREDIT_LINE, CREDIT_SIZE, RULE_PAD, SECTION_GAP } from "./rhythm.js";
import { frame, printable, row, rule, setBlock, setLine, setText, space, stack, widthOf, wrapLines } from "./type.js";

// The broadsheet's pictures. Each function returns a Bitmap no wider than `dress.width`. Everything is one-bit.
// Everyday and Haunt share the layout. The Haunt swaps the face, the rules, the ears and the weather pictures.

export interface Dress {
  haunt: boolean;
  /** Picture width in dots: the content width, which already leaves a margin each side. */
  width: number;
  /** True from about 70 mm of paper. Below it the ears sit above the name plate. */
  wide: boolean;
}

/** One character cell, 12 dots. */
export const MARGIN = 12;

export function dressFor(contentWidth: number, haunt: boolean): Dress {
  const width = Math.max(64, contentWidth);
  return { haunt, width, wide: width >= 480 };
}

const SMALL = 19;
const SMALL_LINE = 23;

/** Rules: thin in the everyday paper, thick and black (mourning rules) in the Haunt. */
const sectionRule = (d: Dress): Bitmap => rule(d.width, d.haunt ? "thick" : "thin");

/**
 * Small capitals under one rule, with SECTION_GAP of paper above the rule and RULE_PAD between the rule and the words
 * and after them. In the Haunt the rule is a mourning rule and a printer's ornament closes the label. Spec paper-calm.
 */
export function sectionLabel(d: Dress, text: string): Bitmap {
  const label = printable("serif", text);
  const lines = wrapLines("serif", label, d.width, { size: SMALL, smallCaps: true, tracking: 2 });
  const parts: Bitmap[] = [
    space(d.width, SECTION_GAP),
    sectionRule(d),
    space(d.width, RULE_PAD),
    setBlock("serif", lines, d.width, { size: SMALL, smallCaps: true, tracking: 2, align: "center", line: 26 }),
  ];
  if (d.haunt) parts.push(space(d.width, RULE_PAD), engraveOrnament({ width: d.width, height: 14 }));
  parts.push(space(d.width, RULE_PAD));
  return stack(parts, d.width, 0);
}

/** A thin rule between headlines. */
export const thinRule = (d: Dress): Bitmap => rule(d.width, "thin");

/** Lines cut to at most `max`, the last ended with an ellipsis when text was lost. */
function cutLines(face: "serif" | "serif-italic" | "headline", lines: string[], max: number, width: number, size: number): string[] {
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  let last = kept[max - 1]!;
  while (last.length > 1 && widthOf(face, `${last}\u2026`, { size }) > width) last = last.slice(0, -1).trimEnd();
  kept[max - 1] = `${last}\u2026`;
  return kept;
}

/** Italic lines, centred. */
export function italicBlock(d: Dress, text: string, size: number, maxLines: number): { bitmap: Bitmap; lines: string[] } {
  const clean = printable("serif-italic", text);
  const lines = cutLines("serif-italic", wrapLines("serif-italic", clean, d.width, { size }), maxLines, d.width, size);
  return { bitmap: setBlock("serif-italic", lines, d.width, { size, align: "center", line: Math.round(size * 1.2) }), lines };
}

/** Small reading text, left aligned or centred. */
export function smallText(d: Dress, text: string, width = d.width, align: "left" | "center" = "center", italic = false, size = SMALL, line = SMALL_LINE): { bitmap: Bitmap; lines: string[] } {
  const face = italic ? "serif-italic" : "serif";
  const clean = printable(face, text);
  const made = setText(face, clean, width, { size, align, line });
  return { bitmap: made.bitmap, lines: made.lines };
}

/** A credit line (weather, news): small italic, centred, quieter than the reading text. */
export const creditText = (d: Dress, text: string, width = d.width): { bitmap: Bitmap; lines: string[] } =>
  smallText(d, text, width, "center", true, CREDIT_SIZE, CREDIT_LINE);

/** A headline in tall capitals: the biggest size from `max` to `min` that wraps to `maxLines` lines. */
export function headline(d: Dress, text: string, max: number, min: number, maxLines: number): { bitmap: Bitmap; lines: string[]; size: number } {
  const clean = printable("headline", text, true);
  let size = max;
  let lines = wrapLines("headline", clean, d.width, { size, tracking: 1 });
  while (lines.length > maxLines && size > min) {
    size -= 2;
    lines = wrapLines("headline", clean, d.width, { size, tracking: 1 });
  }
  lines = cutLines("headline", lines, maxLines, d.width, size);
  return { bitmap: setBlock("headline", lines, d.width, { size, tracking: 1, align: "center", line: Math.round(size * 0.9) }), lines, size };
}

/** The name plate: the biggest lettering that fits the width and the ink limit. Everyday is solid type, the Haunt outlined and filled with lines. */
export function namePlate(d: Dress, title: string, width: number, max = 84): Bitmap {
  const face = d.haunt ? "blackletter-heavy" : "blackletter";
  const text = printable(face, title);
  const size = namePlateSize(d, title, width, max);
  if (size === 0) return setLine("serif", text, { size: 14 }).bitmap;
  const made = d.haunt ? engraveLettering(face, text, { size }) : typeBitmap(face, text, { size });
  return made.ok ? made.bitmap : setLine("serif", text, { size: 14 }).bitmap;
}

/** The size the name plate is set at, or 0 when it falls back to small serif type. Spec polish-layout. */
export function namePlateSize(d: Dress, title: string, width: number, max = 84): number {
  const face = d.haunt ? "blackletter-heavy" : "blackletter";
  const text = printable(face, title);
  for (let size = max; size >= 10; size--) {
    const m = measureType(face, text, { size });
    if (!m.ok || m.width + 2 > width) continue;
    const made = d.haunt ? engraveLettering(face, text, { size }) : typeBitmap(face, text, { size });
    if (made.ok && inkReport(made.bitmap).withinLimit) return size;
  }
  return 0;
}

/** The kind of picture a weather code gets. */
export function weatherKind(code: number): "sun" | "cloud" | "rain" | "fog" {
  if (code <= 1) return "sun";
  if (code <= 3) return "cloud";
  if (code === 45 || code === 48) return "fog";
  // Snow has no engraving of its own: it is drawn as cloud. Drizzle, rain, showers and storms are rain.
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "cloud";
  return "rain";
}

const OMEN: Record<ReturnType<typeof weatherKind>, OmenKind> = { sun: "comet", cloud: "raven", fog: "candle", rain: "storm" };

/** The weather picture for a code: an engraving, and in the Haunt an omen. */
export function weatherPicture(d: Dress, code: number, box: { width: number; height: number }): Bitmap {
  const kind = weatherKind(code);
  if (d.haunt) return engraveOmens(box, OMEN[kind]);
  return kind === "sun" ? engraveSun(box) : kind === "cloud" ? engraveCloud(box) : kind === "rain" ? engraveRain(box) : engraveFog(box);
}

export { engraveBat, engraveCockcrow, engraveGraveyard, engraveMoon, engraveNightSky, engraveSunrise, engraveSunset, frame, row, space, stack, setLine, setBlock };

/** Big figures such as a temperature, in the tall face when tall enough and in the sturdy face below 12 dots of cap height. */
export function figure(text: string, capHeight: number): Bitmap {
  const sturdy = capHeight < 12;
  const face = sturdy ? "headline-sturdy" : "headline";
  const size = Math.round(capHeight / (sturdy ? 0.83 : 0.7));
  return setLine(face, printable(face, text), { size }).bitmap;
}

/** A QR code as dots, drawn by the kit's own layout and renderer, so it is the code the kit prints. */
export function qrBitmap(data: string, profile: DeviceProfile, maxWidth: number): Bitmap | null {
  const printer = { ...profile.printer, contentWidth: Math.max(profile.printer.font.cellWidth, Math.min(maxWidth, profile.printer.paperWidth)) };
  const doc = { version: CURRENT_VERSION, parts: [{ name: "qrCode", data }] } as unknown as ReceiptDocument;
  const laid = layout(doc, printer);
  if (!laid.ok) return null;
  const items = laid.page.placedItems.filter((i) => i.kind === "qr");
  if (items.length === 0) return null;
  const drawn = render(laid.page, printer);
  if (!drawn.ok) return null;
  const x = Math.min(...items.map((i) => i.x));
  const y = Math.min(...items.map((i) => i.y));
  const width = Math.max(...items.map((i) => i.x + i.width)) - x;
  const height = Math.max(...items.map((i) => i.y + i.height)) - y;
  if (width > maxWidth || width < 1 || height < 1) return null;
  const out = createBitmap(width, height);
  for (let yy = 0; yy < height; yy++) for (let xx = 0; xx < width; xx++) if (getDot(drawn.bitmap, x + xx, y + yy) === 1) setDot(out, xx, yy, true);
  return out;
}

