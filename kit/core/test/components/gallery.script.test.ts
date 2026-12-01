import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { pngDriver } from "../../src/raster/png.js";
import { PROFILE_58MM, validateDeviceProfile } from "../../src/raster/profile.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");

function runScript(outDir: string) {
  return spawnSync(process.execPath, ["--import", "./kit/core/scripts/register.mjs", "kit/core/scripts/render-gallery.ts"], {
    cwd: root,
    env: { ...process.env, GALLERY_OUT_DIR: outDir },
    encoding: "utf8",
  });
}

const profile = (() => {
  const checked = validateDeviceProfile(PROFILE_58MM);
  if (!checked.ok) throw new Error(checked.error.message);
  return checked.profile;
})();

const widthOf = (path: string) => {
  const decoded = pngDriver.decode(readFileSync(path), profile);
  if (!decoded.ok) throw new Error(decoded.error.message);
  return decoded.receipts[0]!.bitmap.width;
};

describe("pnpm gallery (Requirements 19.1 to 19.3, 19.5)", () => {
  it("writes four PNGs in Node, at 384 and 576 dots wide", () => {
    const out = mkdtempSync(join(tmpdir(), "gallery-"));
    const run = runScript(out);
    expect(run.status, run.stderr).toBe(0);
    for (const [name, width] of [
      ["gallery-everyday-58mm.png", 384],
      ["gallery-everyday-80mm.png", 576],
      ["gallery-halloween-58mm.png", 384],
      ["gallery-halloween-80mm.png", 576],
    ] as const) {
      expect(run.stdout).toContain(name);
      expect(widthOf(join(out, name)), name).toBe(width);
    }
  }, 60_000);

  it("exits 1 with a message that names the step when the output folder cannot be made", () => {
    const dir = mkdtempSync(join(tmpdir(), "gallery-"));
    const blocker = join(dir, "a-file");
    writeFileSync(blocker, "not a folder");
    const run = runScript(join(blocker, "inside"));
    expect(run.status).toBe(1);
    expect(run.stderr).toContain("gallery failed: folder:");
  }, 60_000);

  it("is wired into the root package.json", () => {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { scripts: Record<string, string> };
    expect(pkg.scripts["gallery"]).toContain("kit/core/scripts/render-gallery.ts");
  });
});
