import { describe, expect, it } from "vitest";
import { defineSkin } from "../../src/components/skin.js";
import type { AcceptedSkin, ComponentDefinition, Skin } from "../../src/components/types.js";
import { goodFake } from "./fakes.js";

const stubLike: ComponentDefinition = {
  ...goodFake,
  name: "stub",
  skinFields: [{ field: "perforation", cells: 2, description: "Perforation." }],
};
const roles: Skin["roles"] = {
  title: { bold: true, upper: false },
  heading: { bold: true, upper: false },
  body: { bold: false, upper: false },
};

describe("defineSkin (Requirements 4.4 to 4.7)", () => {
  it("says the skin, piece, field, cells it has and cells it must have", () => {
    const result = defineSkin({ id: "halloween", label: "H", roles, marks: { stub: { perforation: "x-x" } } }, [stubLike]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    const message = result.errors[0]!.message;
    for (const part of ["halloween", "stub", "perforation", "3", "2"]) expect(message).toContain(part);
    expect(result.errors[0]).toMatchObject({ skin: "halloween", piece: "stub", field: "perforation" });
  });

  it("says when a skin has no Mark for a field", () => {
    const result = defineSkin({ id: "bare", label: "B", roles, marks: {} }, [stubLike]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]!.message).toContain("has no mark");
  });

  it("refuses a skin that has no style for a role", () => {
    const result = defineSkin({ id: "norole", label: "N", roles: { title: roles.title } as Skin["roles"], marks: {} }, []);
    expect(result.ok).toBe(false);
  });

  it("an accepted skin type is not assignable from a plain Skin", () => {
    const plain: Skin = { id: "p", label: "P", roles, marks: {} };
    // @ts-expect-error a Skin that defineSkin has not checked is not an AcceptedSkin
    const refused: AcceptedSkin = plain;
    expect(refused).toBe(plain);
  });
});
