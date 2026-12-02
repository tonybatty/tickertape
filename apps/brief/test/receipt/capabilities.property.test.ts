// Feature: morning-paper, Property 9: The app works with the kit it has
import { CURRENT_VERSION, PROFILE_58MM } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { CAPS_ALL, CAPS_NONE, fakeKit } from "../fakes/fake-kit.js";
import { PROFILES, baseInput } from "../support.js";

function byHand(parts: unknown[]) {
  const ctx = realKit.contextFor(PROFILE_58MM.printer);
  if (!ctx.ok) throw new Error("bad profile");
  const ex = realKit.expand({ version: CURRENT_VERSION, parts }, realKit.componentParts(realKit.everydaySkin), realKit.standardRegistry, undefined, ctx.context);
  if (!ex.ok) return { ok: false, items: [] as { kind: string; cutStyle?: unknown }[] };
  const laid = realKit.layout(ex.document as never, PROFILE_58MM.printer);
  return laid.ok ? { ok: true, items: laid.page.placedItems as unknown as { kind: string; cutStyle?: unknown }[] } : { ok: false, items: [] };
}

const line = (t: string) => ({ name: "textLine", text: [{ text: t, bold: false }] });

describe("Property 9: The app works with the kit it has", () => {
  it("is true for a capability only when the kit accepts the probe", () => {
    const caps = detectCapabilities(realKit, PROFILE_58MM);
    expect(caps.bigStub).toBe(byHand([{ name: "stub", title: "abcdefgh ".repeat(7).slice(0, 60), big: true }]).ok);
      const tear = byHand([line("one"), { name: "cut", style: "tear" }, line("two")]);
    expect(caps.tearCut).toBe(tear.ok && tear.items.some((i) => i.kind === "cut" && i.cutStyle === "tear"));
    // The profile has no partialCut, so it is false whatever the kit can do.
    expect(caps.partialCut).toBe(false);
  });

  it("gives partialCut only for a profile whose printer has it", () => {
    const withPartial = { ...PROFILE_58MM, printer: { ...PROFILE_58MM.printer, partialCut: true } };
    const real = detectCapabilities(realKit, PROFILE_58MM);
    expect(detectCapabilities(realKit, withPartial).partialCut).toBe(real.tearCut);
    expect(detectCapabilities(realKit, { ...PROFILE_58MM, printer: { ...PROFILE_58MM.printer, partialCut: false } }).partialCut).toBe(false);
  });

  it("finds the big stub and the tear cut in the kit on this branch", () => {
    // stub-additions (stage 3b) is merged, so both are there. The fallback stays tested with CAPS_NONE.
    expect(detectCapabilities(realKit, PROFILE_58MM)).toMatchObject({ bigStub: true, tearCut: true });
  });

  it("gives all false and does not throw when expand throws", () => {
    const broken = fakeKit({
      expand: () => {
        throw new Error("boom");
      },
    });
    expect(detectCapabilities(broken, PROFILE_58MM)).toEqual(CAPS_NONE);
  });

  it("builds a paper the kit accepts at every width with the fallback, and with all caps when the kit has them", () => {
    const real = detectCapabilities(realKit, PROFILE_58MM);
    const sets = [CAPS_NONE, ...(real.bigStub && real.tearCut ? [CAPS_ALL] : [])];
    for (const caps of sets) {
      for (const profile of PROFILES) {
        const r = buildPaper(baseInput({ todos: ["One", "Two", "Three"] }), profile, realKit, caps);
        expect(r.ok, `${profile.printer.paperWidth}`).toBe(true);
      }
    }
  });
});
