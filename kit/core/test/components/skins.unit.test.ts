import { describe, expect, it } from "vitest";
import { COMPONENTS, everydaySkin, halloweenSkin } from "../../src/components/index.js";
import { defineSkin } from "../../src/components/skin.js";
import { cells } from "../../src/components/text.js";
import { everydaySkinData, halloweenSkinData } from "../../src/components/skins.js";

describe("the shipped skins (Requirements 4.2, 4.4, 4.8)", () => {
  it("accepts both skins against COMPONENTS", () => {
    expect(defineSkin(everydaySkinData, COMPONENTS).ok).toBe(true);
    expect(defineSkin(halloweenSkinData, COMPONENTS).ok).toBe(true);
    expect(everydaySkin.id).toBe("everyday");
    expect(halloweenSkin.id).toBe("halloween");
  });

  it("makes Halloween bold in every Role and upper case in title and heading", () => {
    for (const role of ["title", "heading", "body"] as const) expect(halloweenSkin.roles[role].bold, role).toBe(true);
    expect(halloweenSkin.roles.title.upper).toBe(true);
    expect(halloweenSkin.roles.heading.upper).toBe(true);
    expect(halloweenSkin.roles.body.upper).toBe(false);
  });

  it("makes every Mark of Halloween differ from the same Mark of everyday, with the same cell counts", () => {
    for (const definition of COMPONENTS) {
      for (const { field, cells: wanted } of definition.skinFields) {
        const everyday = everydaySkin.marks[definition.name]![field]!;
        const halloween = halloweenSkin.marks[definition.name]![field]!;
        expect(halloween, `${definition.name}.${field}`).not.toBe(everyday);
        expect(cells(everyday)).toBe(wanted);
        expect(cells(halloween)).toBe(wanted);
      }
    }
  });

  it("refuses a skin that changes one Mark of any piece by one cell, naming that piece", () => {
    for (const definition of COMPONENTS) {
      for (const { field } of definition.skinFields) {
        for (const change of [(mark: string) => mark + "x", (mark: string) => mark.slice(0, -1)]) {
          const marks = structuredClone(everydaySkinData.marks);
          marks[definition.name]![field] = change(marks[definition.name]![field]!);
          const result = defineSkin({ ...everydaySkinData, marks }, COMPONENTS);
          expect(result.ok, `${definition.name}.${field}`).toBe(false);
          if (!result.ok) expect(result.errors.some((error) => error.piece === definition.name && error.field === field)).toBe(true);
        }
      }
    }
  });
});
