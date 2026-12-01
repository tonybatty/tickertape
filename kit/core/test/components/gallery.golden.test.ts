import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { COMPONENTS, everydaySkin, halloweenSkin } from "../../src/components/index.js";
import { PROFILE_58MM, PROFILE_80MM } from "../../src/raster/profile.js";
import { galleryDocument, renderGallery } from "../../scripts/gallery-document.js";
import { checkGolden } from "../raster/golden.helpers.js";

export const GALLERY_GOLDEN_DIR = join(dirname(fileURLToPath(import.meta.url)), "golden");

describe("gallery goldens (Requirements 19.2, 19.4)", () => {
  it("holds one part for each entry of COMPONENTS, in order", () => {
    const parts = galleryDocument().parts as { name: string }[];
    expect(parts.filter((part) => part.name !== "blankLine" && part.name !== "cut").map((part) => part.name)).toEqual(
      COMPONENTS.map((definition) => definition.name),
    );
    expect(parts[parts.length - 1]!.name).toBe("cut");
  });

  const cases = [
    ["gallery-everyday-58mm", everydaySkin, PROFILE_58MM],
    ["gallery-everyday-80mm", everydaySkin, PROFILE_80MM],
    ["gallery-halloween-58mm", halloweenSkin, PROFILE_58MM],
    ["gallery-halloween-80mm", halloweenSkin, PROFILE_80MM],
  ] as const;

  for (const [name, skin, device] of cases) {
    it(`${name} equals its golden image dot for dot`, () => {
      const drawn = renderGallery(skin, device);
      expect(drawn.ok, drawn.ok ? "" : `${drawn.step}: ${drawn.message}`).toBe(true);
      if (!drawn.ok) return;
      const result = checkGolden(name, drawn.bitmap, GALLERY_GOLDEN_DIR);
      expect(result.ok, result.ok ? "" : result.message).toBe(true);
    });
  }
});
