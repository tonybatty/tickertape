import { describe, expect, it } from "vitest";
import { layout } from "../../src/layout/layout.js";
import { standardRegistry } from "../../src/parts/index.js";
import { PROFILE_58MM, PROFILE_80MM } from "../../src/raster/profile.js";
import { validate } from "../../src/validate/index.js";
import { sampleDocument } from "../../scripts/sample-document.js";

describe("the sample document (Requirement 15.4)", () => {
  it("passes the validator", () => {
    const result = validate(sampleDocument, standardRegistry);
    expect(result.ok, result.ok ? "" : JSON.stringify(result.errors)).toBe(true);
  });

  it("holds bold text, a table, bars, a QR code, three images and a cut", () => {
    const names = (sampleDocument.parts as readonly { name: string }[]).map((p) => p.name);
    for (const name of ["table", "bar", "qrCode", "cut"]) expect(names).toContain(name);
    expect(names.filter((n) => n === "image").length).toBe(3);
    expect(JSON.stringify(sampleDocument)).toContain('"bold":true');
  });

  for (const [name, device] of [
    ["58 mm", PROFILE_58MM],
    ["80 mm", PROFILE_80MM],
  ] as const) {
    it(`lays out at ${name} with no qr-unfit or part-removed note`, () => {
      const result = layout(sampleDocument, device.printer);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const kinds = result.page.layoutReport.map((n) => n.kind);
      expect(kinds).not.toContain("qr-unfit");
      expect(kinds).not.toContain("part-removed");
    });
  }
});
