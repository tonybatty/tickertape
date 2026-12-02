import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { previewDocument } from "../../scripts/render-document.js";
import { EXAMPLE_PATH, ROOT, read } from "./helpers.js";

/** The width of a PNG, from its header: bytes 16 to 19 are big-endian. */
const pngWidth = (bytes: Uint8Array): number => new DataView(bytes.buffer, bytes.byteOffset).getUint32(16);

const runScript = (args: string[]) =>
  spawnSync(process.execPath, ["--import", "./kit/core/scripts/register.mjs", "kit/core/scripts/render-document.ts", ...args], {
    cwd: ROOT,
    encoding: "utf8",
  });

const example = read(EXAMPLE_PATH);

describe("Property 5: A broken document gives a message and no picture", () => {
  // Feature: kiro-skills-hooks, Property 5: A broken document gives a message and no picture
  it("returns two pictures for the example, 384 and 576 dots wide, with the same bytes on a second run", () => {
    const first = previewDocument(example);
    const second = previewDocument(example);
    if (!first.ok || !second.ok) throw new Error("the example did not preview");
    expect(first.pictures.map((picture) => picture.file)).toEqual(["receipt-58mm.png", "receipt-80mm.png"]);
    expect(first.pictures.map((picture) => pngWidth(picture.png))).toEqual([384, 576]);
    expect(first.pictures.map((picture) => Buffer.from(picture.png).toString("base64"))).toEqual(
      second.pictures.map((picture) => Buffer.from(picture.png).toString("base64")),
    );
  });

  const broken: [string, string][] = [
    ["text that is not JSON", "this is not json"],
    ["an empty string", ""],
    ["a document that is not an object", "[1, 2]"],
    ["an unknown part name", JSON.stringify({ version: "1", parts: [{ name: "sparkle" }] })],
    ["a piece option over its limit", JSON.stringify({ version: "1", parts: [{ name: "masthead", title: "x".repeat(41) }] })],
    ["a piece with a missing required option", JSON.stringify({ version: "1", parts: [{ name: "field", label: "Total" }] })],
  ];
  for (const [label, text] of broken) {
    it(`gives a plain message and no pictures for ${label}`, () => {
      const result = previewDocument(text);
      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.message.length).toBeGreaterThan(0);
      expect(result.message).not.toMatch(/null|undefined|\[object/);
    });
  }

  it("as a process: exits 0 and writes two PNGs for the example", () => {
    const out = mkdtempSync(join(tmpdir(), "preview-"));
    const run = runScript([EXAMPLE_PATH, out]);
    expect(run.status, run.stderr).toBe(0);
    expect(readdirSync(out).sort()).toEqual(["receipt-58mm.png", "receipt-80mm.png"]);
    expect(pngWidth(readFileSync(join(out, "receipt-58mm.png")))).toBe(384);
    expect(run.stdout).toContain("receipt-80mm.png");
  });

  it("as a process: exits non-zero with a message and writes no PNG for a bad file or a missing file", () => {
    const out = mkdtempSync(join(tmpdir(), "preview-"));
    const bad = join(mkdtempSync(join(tmpdir(), "preview-in-")), "bad.json");
    writeFileSync(bad, '{ "version": "1", "parts": [{ "name": "sparkle" }] }');
    for (const file of [bad, join(out, "missing.json")]) {
      const run = runScript([file, out]);
      expect(run.status).not.toBe(0);
      expect(run.stderr.length).toBeGreaterThan(0);
      expect(run.stderr).not.toMatch(/\n\s+at /);
      expect(existsSync(join(out, "receipt-58mm.png"))).toBe(false);
    }
  });

  it("as a process: says what to do when no file is given", () => {
    const run = runScript([]);
    expect(run.status).not.toBe(0);
    expect(run.stderr).toContain("pnpm receipt:preview");
  });
});
