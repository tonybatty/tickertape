import { PROFILE_80MM, pngDriver, validateDeviceProfile } from "@tickertape/core";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Validates: Requirement 14.4
describe("the app icons", () => {
  const profile = validateDeviceProfile(PROFILE_80MM);
  if (!profile.ok) throw new Error("profile");
  for (const size of [192, 512]) {
    it(`icon-${size}.png is ${size} by ${size}`, () => {
      const file = fileURLToPath(new URL(`../public/icons/icon-${size}.png`, import.meta.url));
      const decoded = pngDriver.decode(readFileSync(file), profile.profile);
      expect(decoded.ok).toBe(true);
      if (!decoded.ok) return;
      const bitmap = decoded.receipts[0]!.bitmap;
      expect([bitmap.width, bitmap.height]).toEqual([size, size]);
    });
  }
});
