import fc from "fast-check";
import { standardRegistry } from "../../src/parts/index.js";
import { CURRENT_VERSION } from "../../src/version.js";
import { receiptDocumentArbitrary } from "../support/arbitraries.js";
import type { GeneratedDocument } from "../support/arbitraries.js";
import type { Font, LayoutOptions, PrinterProfile } from "../../src/layout/types.js";

// Generators for receipt-layout tests. Documents come from the receipt-document
// Test_Input_Generator; the targeted generators below build one Part at a time.

export const PAPER_WIDTHS = [384, 512, 576] as const;

export const INVISIBLE_CHARACTERS = ["\u00AD", "\u200B", "\u200C", "\u200D", "\u2060", "\uFEFF"] as const;
export const LINE_BREAK_CHARACTERS = ["\n", "\r", "\u0085", "\u2028", "\u2029", "\r\n"] as const;

const ASCII_PRINTABLE = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
const EXTRA_GLYPHS = ["£", "€", "°", "é", "è", "ü", "ñ", "\u2018", "\u2019", "\u201C", "\u201D", "…"];
/** Characters that the generated fonts never have a Glyph for, including a surrogate pair. */
export const UNSUPPORTED_SAMPLE = ["\u{1F600}", "\u4E2D", "\u0416", "\u{1F4A9}"] as const;

export const fontArbitrary: fc.Arbitrary<Font> = fc
  .record({
    cellWidth: fc.constantFrom(6, 8, 9, 12),
    lineHeight: fc.constantFrom(17, 24),
    extra: fc.subarray(EXTRA_GLYPHS),
  })
  .map(({ cellWidth, lineHeight, extra }) => ({
    characters: new Set([...ASCII_PRINTABLE, ...extra]),
    cellWidth,
    lineHeight,
  }));

export const printerProfileArbitrary: fc.Arbitrary<PrinterProfile> = fc
  .record({
    paperWidth: fc.constantFrom(...PAPER_WIDTHS),
    font: fontArbitrary,
    dotsPerMm: fc.constantFrom(8, 12),
    cutterMm: fc.integer({ min: 0, max: 20 }),
    bandLimit: fc.integer({ min: 24, max: 256 }),
    headExtra: fc.integer({ min: 0, max: 64 }),
    contentFraction: fc.option(fc.double({ min: 0, max: 1, noNaN: true }), { nil: undefined }),
    qrModuleDots: fc.option(fc.integer({ min: 1, max: 8 }), { nil: undefined }),
  })
  .map(({ paperWidth, font, dotsPerMm, cutterMm, bandLimit, headExtra, contentFraction, qrModuleDots }) => {
    const profile: PrinterProfile = {
      paperWidth,
      dotsPerMm,
      cutterMm,
      bandLimit,
      printHeadWidth: paperWidth + headExtra,
      font,
    };
    if (contentFraction !== undefined) {
      // Between one cell width and Paper_Width, inclusive.
      profile.contentWidth = Math.round(font.cellWidth + contentFraction * (paperWidth - font.cellWidth));
    }
    if (qrModuleDots !== undefined) profile.qrModuleDots = qrModuleDots;
    return profile;
  });

export const layoutOptionsArbitrary: fc.Arbitrary<LayoutOptions> = fc.oneof(
  fc.constant<LayoutOptions>({}),
  fc.integer({ min: 1, max: 2000 }).map((lengthBudgetMm): LayoutOptions => ({ lengthBudgetMm })),
);

type RunInstance = { text: string; bold: boolean };

/** A run of text that may hold Invisible_Characters, Line_Break_Characters and Unsupported_Characters. */
const textUnit = fc.oneof(
  { weight: 12, arbitrary: fc.constantFrom(...ASCII_PRINTABLE.slice(1)) },
  { weight: 3, arbitrary: fc.constant(" ") },
  { weight: 2, arbitrary: fc.constantFrom(...EXTRA_GLYPHS) },
  { weight: 1, arbitrary: fc.constantFrom(...UNSUPPORTED_SAMPLE) },
  { weight: 1, arbitrary: fc.constantFrom(...INVISIBLE_CHARACTERS) },
  { weight: 1, arbitrary: fc.constantFrom(...LINE_BREAK_CHARACTERS) },
);

export const styledRunArbitrary: fc.Arbitrary<RunInstance> = fc.record({
  text: fc.array(textUnit, { minLength: 1, maxLength: 40 }).map((units) => units.join("")),
  bold: fc.boolean(),
});

export const styledTextArbitrary: fc.Arbitrary<RunInstance[]> = fc.array(styledRunArbitrary, {
  minLength: 1,
  maxLength: 4,
});

/** Styled_Text with no Invisible_Characters, Line_Break_Characters or Unsupported_Characters. */
export const plainStyledTextArbitrary: fc.Arbitrary<RunInstance[]> = fc.array(
  fc.record({
    text: fc
      .array(fc.constantFrom(...ASCII_PRINTABLE), { minLength: 1, maxLength: 40 })
      .map((units) => units.join("")),
    bold: fc.boolean(),
  }),
  { minLength: 1, maxLength: 4 },
);

const indentArbitrary = fc.option(fc.integer({ min: 0, max: 64 }), { nil: undefined });

function withOptional<T extends Record<string, unknown>>(base: T, optional: Record<string, unknown>): T {
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(optional)) {
    if (value !== undefined) out[key] = value;
  }
  return out as T;
}

export const textLineArbitrary = fc
  .record({ text: styledTextArbitrary, indent: indentArbitrary })
  .map(({ text, indent }) => withOptional({ name: "textLine", text }, { indent }));

export const barArbitrary = fc
  .record({
    value: fc.oneof(
      fc.integer({ min: -1000, max: 1000 }),
      fc.double({ min: -1e6, max: 1e6, noNaN: true, noDefaultInfinity: true }),
    ),
    indent: indentArbitrary,
  })
  .map(({ value, indent }) => withOptional({ name: "bar", value }, { indent }));

/** Adjacent bars that share one indent, so the run shares one scale. */
export const barRunArbitrary = fc
  .record({ indent: indentArbitrary, values: fc.array(fc.integer({ min: -1000, max: 1000 }), { minLength: 1, maxLength: 8 }) })
  .map(({ indent, values }) => values.map((value) => withOptional({ name: "bar", value }, { indent })));

const cellArbitrary = fc.array(
  fc.record({
    text: fc.array(fc.constantFrom(...ASCII_PRINTABLE.slice(1)), { minLength: 1, maxLength: 12 }).map((u) => u.join("")),
    bold: fc.boolean(),
  }),
  { minLength: 1, maxLength: 2 },
);

export const tableArbitrary = fc
  .integer({ min: 1, max: 5 })
  .chain((columnCount) =>
    fc.record({
      columns: fc.array(
        fc.record({
          priority: fc.option(fc.integer({ min: 0, max: 100 }), { nil: undefined }),
          minWidth: fc.option(fc.integer({ min: 1, max: 10 }), { nil: undefined }),
        }),
        { minLength: columnCount, maxLength: columnCount },
      ),
      // Rows may have more or fewer cells than there are columns.
      rows: fc.array(fc.array(cellArbitrary, { minLength: 1, maxLength: columnCount + 2 }), { minLength: 1, maxLength: 4 }),
      headerRows: fc.option(fc.array(fc.array(cellArbitrary, { minLength: 1, maxLength: columnCount }), { minLength: 1, maxLength: 2 }), { nil: undefined }),
      footerRows: fc.option(fc.array(fc.array(cellArbitrary, { minLength: 1, maxLength: columnCount }), { minLength: 1, maxLength: 2 }), { nil: undefined }),
      indent: indentArbitrary,
    }),
  )
  .map(({ columns, rows, headerRows, footerRows, indent }) =>
    withOptional(
      {
        name: "table",
        columns: columns.map((c) => withOptional({}, c)),
        rows,
      },
      { headerRows, footerRows, indent },
    ),
  );

export const listItemArbitrary = fc.record({
  name: fc.constant("listItem"),
  text: styledTextArbitrary,
});

/** Lists of 1 to 120 items. */
export const listArbitrary = fc
  .record({
    items: fc.oneof(
      { weight: 3, arbitrary: fc.array(listItemArbitrary, { minLength: 1, maxLength: 8 }) },
      // Long lists, so the marker width reaches two and three digits.
      { weight: 1, arbitrary: fc.array(listItemArbitrary, { minLength: 90, maxLength: 120 }) },
    ),
    markerStyle: fc.option(fc.constantFrom("bullet", "numbered"), { nil: undefined }),
    indent: indentArbitrary,
  })
  .map(({ items, markerStyle, indent }) => withOptional({ name: "list", items }, { markerStyle, indent }));

const base64Pixel = fc.constantFrom("AAAA", "/wAA", "AP8A");

export const imageArbitrary = fc
  .record({
    width: fc.integer({ min: 1, max: 1200 }),
    height: fc.integer({ min: 1, max: 1200 }),
    data: base64Pixel,
    alignment: fc.option(fc.constantFrom("left", "center", "right"), { nil: undefined }),
    fill: fc.option(fc.boolean(), { nil: undefined }),
    widthMm: fc.option(fc.integer({ min: 1, max: 200 }), { nil: undefined }),
    indent: indentArbitrary,
  })
  .map(({ width, height, data, alignment, fill, widthMm, indent }) =>
    withOptional(
      { name: "image", image: { data, width, height, byteSize: 3 } },
      { alignment, fill, widthMm, indent },
    ),
  );

export const qrCodeArbitrary = fc
  .record({
    data: fc.oneof(
      fc.string({ minLength: 1, maxLength: 60 }),
      fc.string({ minLength: 200, maxLength: 800 }),
      // Near the default maxQrDataLength, so a narrow paper cannot fit it.
      fc.string({ minLength: 2900, maxLength: 2953 }),
    ),
    indent: indentArbitrary,
  })
  .map(({ data, indent }) => withOptional({ name: "qrCode", data }, { indent }));

export const cutArbitrary = fc.constant({ name: "cut" });

/** One Part of any kind the targeted generators cover, for building documents from them. */
export const targetedPartArbitrary = fc.oneof(
  textLineArbitrary,
  barArbitrary,
  tableArbitrary,
  listArbitrary,
  imageArbitrary,
  qrCodeArbitrary,
  cutArbitrary,
);

export const targetedDocumentArbitrary: fc.Arbitrary<GeneratedDocument> = fc
  .array(targetedPartArbitrary, { minLength: 1, maxLength: 6 })
  .map((parts) => ({ version: CURRENT_VERSION, parts }));

/** Whole documents from the receipt-document Test_Input_Generator. */
export const documentArbitrary: fc.Arbitrary<GeneratedDocument> = receiptDocumentArbitrary(standardRegistry);
