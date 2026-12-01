import type { ImagePart } from "../types.js";
import type { LayoutNote, PartLayouter, PlacedItem, Row } from "./types.js";
import { applyIndent } from "./rows.js";

/** Splits `height` dots into consecutive `[offset, size]` bands of at most `limit` dots, with no gap or overlap. */
export function splitIntoBands(height: number, limit: number): { offset: number; size: number }[] {
  const step = Math.max(1, limit);
  const bands: { offset: number; size: number }[] = [];
  for (let offset = 0; offset < height; offset += step) bands.push({ offset, size: Math.min(step, height - offset) });
  return bands;
}

/**
 * The Image_Layouter (Requirement 10). Width comes from `fill`, then `widthMm`,
 * then the declared width. A width over the Available_Width is scaled down with
 * an `image-scaled` note. A tall image is cut into bands of at most Band_Limit.
 */
export const layoutImage: PartLayouter = (part, metrics, ctx) => {
  const { image, alignment, fill, widthMm, indent } = part as ImagePart;
  const { profile } = ctx;
  const { inner, x, notes: indentNotes } = applyIndent(indent, metrics, ctx);
  const notes: LayoutNote[] = [...indentNotes];
  const available = Math.max(1, inner.availableWidth);

  const requested =
    fill === true
      ? available
      : widthMm !== undefined
        ? Math.round(widthMm * profile.dotsPerMm)
        : image.width;
  const wanted = Math.max(1, requested);
  const width = Math.min(wanted, available);
  if (wanted > available) {
    notes.push({ kind: "image-scaled", path: ctx.path, requestedWidth: wanted, width });
  }
  const height = Math.max(1, Math.round((width * image.height) / image.width));

  const free = available - width;
  const offsetX = alignment === "center" ? Math.floor(free / 2) : alignment === "right" ? free : 0;

  // One copy for all bands of this Part, so the Page keeps no reference into the input document.
  const picture = { ...image };
  const rows: Row[] = splitIntoBands(height, profile.bandLimit).map(({ offset, size }) => {
    const item: PlacedItem = { kind: "image", x: x + offsetX, y: 0, width, height: size, offsetY: offset, image: picture };
    return { height: size, items: [item], isCut: false };
  });
  return { rows, notes, spans: [] };
};
