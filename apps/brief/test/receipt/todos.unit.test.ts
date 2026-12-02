import { PROFILE_58MM } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { todoStub, todosChildren } from "../../src/receipt/todos.js";
import { CAPS_NONE } from "../fakes/fake-kit.js";
import { baseInput, squash } from "../support.js";

const ctx = (() => {
  const c = realKit.contextFor(PROFILE_58MM.printer);
  if (!c.ok) throw new Error("profile");
  return c.context;
})();

describe("to-do stubs", () => {
  it("breaks a 60-character to-do and a 40-letter word without loss", () => {
    const long = "Take the blue folder to the post office before twelve noon x";
    const word = "a".repeat(40);
    for (const todo of [long.slice(0, 60), word]) {
      const r = buildPaper(baseInput({ todos: [todo] }), PROFILE_58MM, realKit, CAPS_NONE);
      expect(r.ok).toBe(true);
      if (r.ok) expect(squash(r.page.plainText)).toContain(squash(todo));
    }
  });

  it("puts a line of '- ' as wide as the columns between two to-dos", () => {
    const children = todosChildren(["One", "Two"], CAPS_NONE, ctx, false)!;
    const line = "- ".repeat(16).slice(0, ctx.columns).trimEnd();
    // Above the top stub, and between the two.
    for (const at of [0, 2]) expect((children[at] as { text: { text: string }[] }).text[0]!.text).toBe(line);
    expect(children).toHaveLength(4);
  });

  it("makes the fallback stub lines bold", () => {
    const stub = todoStub("Buy milk", 0, CAPS_NONE, ctx) as { children: { name: string; text?: { bold: boolean }[] }[] };
    const lines = stub.children.filter((c) => c.name === "textLine");
    expect(lines.length).toBeGreaterThan(0);
    for (const l of lines) expect(l.text!.every((r) => r.bold)).toBe(true);
  });
});
