import { expect, test } from "vitest";
import { imagePart, layOne, normalize } from "./media.helpers.js";
import { makeFont } from "./fonts.js";

const profile = normalize({
  paperWidth: 384,
  dotsPerMm: 8,
  cutterMm: 5,
  bandLimit: 100,
  printHeadWidth: 384,
  font: makeFont(),
});

test("an image wider than the paper is scaled down with a note", () => {
  const result = layOne(imagePart(768, 100), profile);
  expect(result.rows[0]!.items[0]).toMatchObject({ width: 384, height: 50 });
  expect(result.notes).toContainEqual({ kind: "image-scaled", path: ["parts", 0], requestedWidth: 768, width: 384 });
});

test("fill wins over widthMm", () => {
  const result = layOne(imagePart(100, 100, { fill: true, widthMm: 10 }), profile);
  expect(result.rows[0]!.items[0]!.width).toBe(384);
});

test("widthMm sets the width in dots", () => {
  expect(layOne(imagePart(100, 100, { widthMm: 10 }), profile).rows[0]!.items[0]!.width).toBe(80);
});

test("a tall image is split into bands", () => {
  const result = layOne(imagePart(100, 250), profile);
  expect(result.rows.map((r) => r.height)).toEqual([100, 100, 50]);
  expect(result.rows.map((r) => r.items[0]!.offsetY)).toEqual([0, 100, 200]);
});

test("height is never less than 1", () => {
  expect(layOne(imagePart(1000, 1, { widthMm: 1 }), profile).rows[0]!.height).toBe(1);
});
