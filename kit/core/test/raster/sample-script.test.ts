import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { diffBitmaps } from "../../src/raster/bitmap.js";
import { pngDriver } from "../../src/raster/png.js";
import { PROFILE_58MM, validateDeviceProfile } from "../../src/raster/profile.js";
import { GOLDEN_DIR } from "./golden.helpers.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");

function runScript(outDir: string) {
  return spawnSync(process.execPath, ["--import", "./kit/core/scripts/register.mjs", "kit/core/scripts/render-sample.ts"], {
    cwd: root,
    env: { ...process.env, SAMPLE_OUT_DIR: outDir },
    encoding: "utf8",
  });
}

const profile = (() => {
  const checked = validateDeviceProfile(PROFILE_58MM);
  if (!checked.ok) throw new Error(checked.error.message);
  return checked.profile;
})();

const read = (path: string) => {
  const decoded = pngDriver.decode(readFileSync(path), profile);
  if (!decoded.ok) throw new Error(decoded.error.message);
  return decoded.receipts[0]!.bitmap;
};

describe("pnpm sample:raster (Requirements 15.1, 15.2)", () => {
  it("writes both PNGs in Node, at 384 and 576 dots wide, equal to the golden images", () => {
    const out = mkdtempSync(join(tmpdir(), "sample-raster-"));
    const run = runScript(out);
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toContain("receipt-58mm.png");
    expect(run.stdout).toContain("receipt-80mm.png");

    const small = read(join(out, "receipt-58mm.png"));
    const large = read(join(out, "receipt-80mm.png"));
    expect(small.width).toBe(384);
    expect(large.width).toBe(576);
    expect(diffBitmaps(small, read(join(GOLDEN_DIR, "receipt-58mm.png"))).equal).toBe(true);
    expect(diffBitmaps(large, read(join(GOLDEN_DIR, "receipt-80mm.png"))).equal).toBe(true);
  });

  it("exits non-zero with a message when the output folder cannot be made", () => {
    const dir = mkdtempSync(join(tmpdir(), "sample-raster-"));
    const blocker = join(dir, "a-file");
    writeFileSync(blocker, "not a folder");
    const run = runScript(join(blocker, "inside"));
    expect(run.status).not.toBe(0);
    expect(run.stderr).toContain("sample:raster failed");
  });

  it("is wired into the root package.json", () => {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { scripts: Record<string, string> };
    expect(pkg.scripts["sample:raster"]).toContain("kit/core/scripts/render-sample.ts");
  });
});
