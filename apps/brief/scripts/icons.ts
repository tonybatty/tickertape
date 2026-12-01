// Draws the two placeholder app icons, a ticket stub on paper, with the kit's pngDriver.
// Run: node --import ./kit/core/scripts/register.mjs apps/brief/scripts/icons.ts
import { writeFileSync } from "node:fs";
import { PROFILE_80MM, createBitmap, fillRect, pngDriver, validateDeviceProfile } from "@tickertape/core";

const profile = validateDeviceProfile(PROFILE_80MM);
if (!profile.ok) throw new Error("profile");

for (const size of [192, 512]) {
  const b = createBitmap(size, size);
  const u = size / 16;
  fillRect(b, 0, 0, size, size, true);
  fillRect(b, 3 * u, 2 * u, 10 * u, 12 * u, false);
  for (let x = 3 * u; x < 13 * u; x += u) fillRect(b, x, 5 * u, u / 2, u / 4, true);
  for (let row = 0; row < 4; row++) fillRect(b, 5 * u, (7 + row * 1.5) * u, 6 * u, u / 2, true);
  const out = pngDriver.encode({ receipts: [b] }, profile.profile);
  if (!out.ok) throw new Error("encode");
  writeFileSync(new URL(`../public/icon-${size}.png`, import.meta.url), out.outputs[0]!);
}
