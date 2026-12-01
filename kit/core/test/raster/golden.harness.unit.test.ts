import { existsSync, mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createBitmap, setDot } from "../../src/raster/bitmap.js";
import { checkGolden } from "./golden.helpers.js";

const dir = () => mkdtempSync(join(tmpdir(), "golden-"));

describe("golden harness (Requirements 14.2 to 14.4)", () => {
  it("passes for a Bitmap equal to the golden image", () => {
    const d = dir();
    const b = createBitmap(13, 5);
    setDot(b, 3, 2, true);
    expect(checkGolden("a", b, d, "1")).toEqual({ ok: true, wrote: true });
    expect(checkGolden("a", b, d, undefined)).toEqual({ ok: true });
  });

  it("reports a changed dot with the count and its position", () => {
    const d = dir();
    const b = createBitmap(13, 5);
    checkGolden("a", b, d, "1");
    setDot(b, 3, 2, true);
    const result = checkGolden("a", b, d, undefined);
    expect(result).toMatchObject({ ok: false });
    if (!result.ok) expect(result.message).toContain("1 dots differ");
    if (!result.ok) expect(result.message).toContain("3,2");
  });

  it("reports a different size", () => {
    const d = dir();
    checkGolden("a", createBitmap(8, 8), d, "1");
    const result = checkGolden("a", createBitmap(8, 9), d, undefined);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain("8 by 8");
  });

  it("fails naming the file when the golden image is missing", () => {
    const d = dir();
    const result = checkGolden("missing-one", createBitmap(8, 8), d, undefined);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain("missing-one.png");
  });

  it("never writes unless UPDATE_GOLDEN is exactly 1", () => {
    for (const update of [undefined, "", "0", "true", "yes"]) {
      const d = dir();
      checkGolden("x", createBitmap(8, 8), d, update);
      expect(existsSync(join(d, "x.png"))).toBe(false);
      expect(readdirSync(d)).toEqual([]);
    }
  });

  it("replaces a golden image only when updating", () => {
    const d = dir();
    const first = createBitmap(8, 8);
    checkGolden("a", first, d, "1");
    const second = createBitmap(8, 8);
    setDot(second, 0, 0, true);
    expect(checkGolden("a", second, d, undefined).ok).toBe(false);
    expect(checkGolden("a", second, d, "1")).toEqual({ ok: true, wrote: true });
    expect(checkGolden("a", second, d, undefined)).toEqual({ ok: true });
  });
});
