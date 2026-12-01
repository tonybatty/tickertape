import { expect, test } from "vitest";
import { layOne, normalize } from "./media.helpers.js";
import { QR_CAPACITY_L, qrVersionFor } from "../../src/layout/qr.js";
import { makeFont } from "./fonts.js";

const profileOf = (paperWidth: number, extra: Record<string, unknown> = {}) =>
  normalize({
    paperWidth,
    dotsPerMm: 8,
    cutterMm: 5,
    bandLimit: 256,
    printHeadWidth: paperWidth,
    font: makeFont(),
    ...extra,
  });

const qr = (data: string, extra: Record<string, unknown> = {}) => ({ name: "qrCode", data, ...extra });
const qrItems = (r: ReturnType<typeof layOne>) => r.rows.flatMap((row) => row.items).filter((i) => i.kind === "qr");

test("the capacity table has 40 versions ending at 2953", () => {
  expect(QR_CAPACITY_L).toHaveLength(40);
  expect(QR_CAPACITY_L[0]).toBe(17);
  expect(QR_CAPACITY_L[39]).toBe(2953);
});

test("version 1 holds 17 bytes and has 21 modules", () => {
  const result = layOne(qr("a".repeat(17)), profileOf(576));
  expect(qrItems(result)[0]).toMatchObject({ modules: 21, moduleDots: 4, width: 116, height: 116 });
});

test("18 bytes need version 2", () => {
  expect(qrVersionFor(18)).toBe(2);
  expect(qrItems(layOne(qr("a".repeat(18)), profileOf(576)))[0]).toMatchObject({ modules: 25 });
});

test("version 40 holds 2953 bytes and has 177 modules, and 2954 bytes hold no version", () => {
  expect(qrVersionFor(2953)).toBe(40);
  expect(qrVersionFor(2954)).toBeUndefined();
  const profile = profileOf(576, { qrModuleDots: 3 });
  // 185 modules with the quiet zone: floor(576 / 185) = 3 dots.
  expect(qrItems(layOne(qr("a".repeat(2953)), profile))[0]).toMatchObject({ modules: 177, moduleDots: 3 });
  const over = layOne(qr("a".repeat(2954)), profile);
  expect(qrItems(over)).toHaveLength(0);
  expect(over.notes.some((n) => n.kind === "qr-unfit")).toBe(true);
});

test("size is counted in bytes, not code points", () => {
  // 6 euro signs are 6 code points but 18 bytes: version 2, not version 1.
  expect(qrItems(layOne(qr("€".repeat(6)), profileOf(576)))[0]).toMatchObject({ modules: 25 });
});

test("a code too big for the paper gives the unfit Row and note", () => {
  // 6-dot cells give 25 columns on 150 dots, enough for the whole message.
  const result = layOne(qr("a".repeat(2953)), profileOf(384, { contentWidth: 150, font: { ...makeFont(), cellWidth: 6 } }));
  expect(qrItems(result)).toHaveLength(0);
  expect(result.rows).toHaveLength(1);
  expect(result.rows[0]!.items.map((i) => i.text).join("")).toBe("[QR code does not fit]");
  expect(result.notes).toContainEqual({
    kind: "qr-unfit",
    path: ["parts", 0],
    neededWidth: 185,
    availableWidth: 150,
  });
});

test("the unfit text is cut to the columns on a narrow area", () => {
  const result = layOne(qr("a".repeat(100)), profileOf(384, { contentWidth: 120 }));
  const columns = 10; // 120 dots of 12-dot cells
  expect(result.rows.every((r) => r.items.every((i) => (i.text ?? "").length <= columns))).toBe(true);
});

test("a reduced module size adds a qr-scaled note", () => {
  // Version 1 is 29 modules with the quiet zone: floor(100 / 29) = 3 dots, below the default 4.
  const result = layOne(qr("a".repeat(10)), profileOf(384, { contentWidth: 100 }));
  expect(qrItems(result)[0]).toMatchObject({ moduleDots: 3, width: 87 });
  expect(result.notes).toContainEqual({ kind: "qr-scaled", path: ["parts", 0], moduleDots: 3 });
});

test("a code taller than the Band_Limit is split with offsets", () => {
  const items = qrItems(layOne(qr("a".repeat(17)), profileOf(576, { bandLimit: 50 }))); // side 116
  expect(items.map((i) => [i.offsetY, i.height])).toEqual([
    [0, 50],
    [50, 50],
    [100, 16],
  ]);
});

test("a qrCode sits at the indent start", () => {
  expect(qrItems(layOne(qr("a", { indent: 2 }), profileOf(576)))[0]!.x).toBe(24);
});
