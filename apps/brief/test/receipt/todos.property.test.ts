// Feature: morning-paper, Property 7: To-dos print first at the bottom, one stub each
// Feature: morning-paper, Property 8: A full cut is never made between stubs
import { PROFILE_58MM } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { detectCapabilities } from "../../src/receipt/capabilities.js";
import { normaliseTodos, todosChildren } from "../../src/receipt/todos.js";
import { CAPS_ALL, CAPS_NONE } from "../fakes/fake-kit.js";
import { PROFILES, allParts, baseInput, squash, todoTextArb } from "../support.js";

const real = detectCapabilities(realKit, PROFILE_58MM);
const capSets = [CAPS_NONE, ...(real.bigStub && real.tearCut ? [CAPS_ALL] : [])];
const listArb = fc.array(todoTextArb, { minLength: 1, maxLength: 8 });

describe("Property 7: To-dos print first at the bottom, one stub each", () => {
  it("prints every word, in reverse order, one stub each, n tear lines (one above every stub)", () => {
    fc.assert(
      fc.property(listArb, fc.constantFrom(...PROFILES), fc.constantFrom(...capSets), (todos, profile, caps) => {
        const ctx = realKit.contextFor(profile.printer);
        if (!ctx.ok) throw new Error("profile");
        const children = todosChildren(todos, caps, ctx.context, false)!;
        // A tear line above every stub (the top one too), stubs and tears alternating, none after the last stub.
        expect(children.length).toBe(2 * todos.length);
        children.forEach((part, k) => {
          const isTear = part["name"] === "cut" || (part["name"] === "textLine" && JSON.stringify(part).includes("- -"));
          expect(isTear, `part ${k}`).toBe(k % 2 === 0);
        });
        const r = buildPaper(baseInput({ todos }), profile, realKit, caps);
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        const text = squash(r.page.plainText);
        let from = text.length;
        for (const todo of todos) {
          const at = text.lastIndexOf(squash(todo), from);
          expect(at, todo).toBeGreaterThanOrEqual(0);
          from = at - 1;
        }
      }),
      { numRuns: 100 },
    );
  });

  it("normalises the list", () => {
    fc.assert(
      fc.property(fc.array(fc.oneof(fc.string({ maxLength: 70 }), fc.integer())), (raw) => {
        const out = normaliseTodos(raw);
        expect(out.length).toBeLessThanOrEqual(8);
        for (const t of out) {
          expect(t).toBe(t.trim());
          expect(t.length).toBeGreaterThan(0);
          expect(Array.from(t).length).toBeLessThanOrEqual(60);
        }
      }),
      { numRuns: 100 },
    );
  });
});

describe("Property 8: A full cut is never made between stubs", () => {
  it("never holds a full cut, and no cut at all without tearCut", () => {
    fc.assert(
      fc.property(listArb, fc.constantFrom(...capSets), fc.boolean(), fc.constantFrom(...PROFILES), (todos, caps, partial, profile) => {
        const ctx = realKit.contextFor(profile.printer);
        if (!ctx.ok) throw new Error("profile");
        const cuts = allParts(todosChildren(todos, caps, ctx.context, partial)).filter((p) => p["name"] === "cut");
        for (const c of cuts) expect(c["style"] === "tear" || c["style"] === "partial").toBe(true);
        if (!caps.tearCut) expect(cuts).toEqual([]);
        if (cuts.some((c) => c["style"] === "partial")) expect(caps.partialCut && partial).toBe(true);
      }),
      { numRuns: 100 },
    );
  });
});
