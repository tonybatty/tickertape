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
  return spawnSync(process.execPath, ["--import", "./kit/core/scripts/register.mjs", "kit/core/scripts/render-todo-gallery.ts"], {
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

describe("pnpm gallery:todo (Requirement 7.2)", () => {
  it("writes two PNGs in Node, at 384 and 576 dots wide", () => {
    const out = mkdtempSync(join(tmpdir(), "todo-"));
    const run = runScript(out);
    expect(run.status, run.stderr).toBe(0);
    for (const [name, width] of [["todo-58mm.png", 384], ["todo-80mm.png", 576]] as const) {
      expect(run.stdout).toContain(name);
      expect(widthOf(join(out, name)), name).toBe(width);
    }
  }, 60_000);

  it("exits 1 with a message that starts gallery:todo failed: when the folder cannot be made", () => {
    const dir = mkdtempSync(join(tmpdir(), "todo-"));
    const blocker = join(dir, "a-file");
    writeFileSync(blocker, "not a folder");
    const run = runScript(join(blocker, "inside"));
    expect(run.status).toBe(1);
    expect(run.stderr.startsWith("gallery:todo failed:")).toBe(true);
  }, 60_000);

  it("is wired into the root package.json", () => {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { scripts: Record<string, string> };
    expect(pkg.scripts["gallery:todo"]).toContain("kit/core/scripts/render-todo-gallery.ts");
  });
});
