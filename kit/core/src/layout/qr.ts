import type { QrCodePart } from "../types.js";
import { splitIntoBands } from "./image.js";
import { applyIndent, lineToRow } from "./rows.js";
import { truncateLine } from "./truncate.js";
import type { PartLayouter, PlacedItem, Row, ShapedChar } from "./types.js";

/** Byte-mode capacity at error correction level L, for QR versions 1 to 40. */
export const QR_CAPACITY_L: readonly number[] = [
  17, 32, 53, 78, 106, 134, 154, 192, 230, 271, 321, 367, 425, 458, 520, 586, 644, 718, 792, 858, 929, 1003, 1091,
  1171, 1273, 1367, 1465, 1528, 1628, 1732, 1840, 1952, 2068, 2188, 2303, 2431, 2563, 2699, 2809, 2953,
];

export const QR_UNFIT_TEXT = "[QR code does not fit]";

/** The smallest version that holds `bytes`, or undefined when none does. */
export function qrVersionFor(bytes: number): number | undefined {
  const index = QR_CAPACITY_L.findIndex((capacity) => capacity >= bytes);
  return index < 0 ? undefined : index + 1;
}

const utf8Length = (text: string): number => new TextEncoder().encode(text).length;

/** The QR_Layouter (Requirement 17). It sizes the symbol and never encodes it. */
export const layoutQr: PartLayouter = (part, metrics, ctx) => {
  const { data, indent } = part as QrCodePart;
  const { profile } = ctx;
  const { inner, x, notes: indentNotes } = applyIndent(indent, metrics, ctx);
  const version = qrVersionFor(utf8Length(data));

  if (version !== undefined) {
    const modules = 17 + 4 * version;
    const moduleDots = Math.min(profile.qrModuleDots, Math.floor(inner.availableWidth / (modules + 8)));
    if (moduleDots >= 1) {
      const side = (modules + 8) * moduleDots;
      const rows: Row[] = splitIntoBands(side, profile.bandLimit).map(({ offset, size }) => {
        const item: PlacedItem = {
          kind: "qr",
          x,
          y: 0,
          width: side,
          height: size,
          data,
          modules,
          moduleDots,
          offsetY: offset,
        };
        return { height: size, items: [item], isCut: false };
      });
      const notes = [...indentNotes];
      if (moduleDots < profile.qrModuleDots) notes.push({ kind: "qr-scaled", path: ctx.path, moduleDots });
      return { rows, notes, spans: [] };
    }
  }

  // Nothing fits: one text Row, and the width the code would have needed at one dot per module.
  const needed = 17 + 4 * (version ?? QR_CAPACITY_L.length) + 8;
  const message: ShapedChar[] = [...QR_UNFIT_TEXT].map((codePoint) => ({ codePoint, bold: false, isPlaceholder: false }));
  const cut = truncateLine(message, Math.max(1, inner.columns), ctx.path);
  return {
    rows: [lineToRow(cut.line, x, ctx)],
    notes: [
      ...indentNotes,
      ...cut.notes,
      { kind: "qr-unfit", path: ctx.path, neededWidth: needed, availableWidth: inner.availableWidth },
    ],
    spans: [],
  };
};
