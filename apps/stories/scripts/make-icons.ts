// Draws the two app icons, a ghost on the dark page colour, with the kit's pngDriver. The picture is 16 by 16
// one-bit pixels, scaled by whole numbers with no smoothing, so it needs no tool outside the repository.
// Run: node --import ./kit/core/scripts/register.mjs apps/stories/scripts/make-icons.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { PROFILE_80MM, createBitmap, fillRect, pngDriver, validateDeviceProfile } from "@tickertape/core";

const GHOST = [
  "................",
  ".....######.....",
  "...##########...",
  "..############..",
  "..##..####..##..",
  "..##..####..##..",
  "..############..",
  "..############..",
  "..############..",
  "..############..",
  "..############..",
  "..############..",
  "..############..",
  "..##.##..##.##..",
  "................",
  "................",
];

const profile = validateDeviceProfile(PROFILE_80MM);
if (!profile.ok) throw new Error("The device profile is not valid.");

mkdirSync(new URL("../public/icons/", import.meta.url), { recursive: true });
for (const size of [192, 512]) {
  const scale = size / 16;
  const bitmap = createBitmap(size, size);
  // True is a printed dot, so the page is filled and the ghost is cut out of it.
  fillRect(bitmap, 0, 0, size, size, true);
  GHOST.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell === "#") fillRect(bitmap, x * scale, y * scale, scale, scale, false);
    });
  });
  const out = pngDriver.encode({ receipts: [bitmap] }, profile.profile);
  if (!out.ok) throw new Error("The icon could not be encoded.");
  writeFileSync(new URL(`../public/icons/icon-${size}.png`, import.meta.url), out.outputs[0]!);
}
