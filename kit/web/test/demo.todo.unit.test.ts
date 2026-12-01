import { describe, expect, test } from "vitest";
import { addTodoButton, startDemo, type ButtonDocument } from "../demo/demo.js";
import { createFakeClock } from "./fake-clock.js";
import { createMemorySurface } from "./memory-surface.js";

describe("the to-do button of the demo (Requirement 7.4)", () => {
  test("adds a button labelled Print to-do stubs that prints the stubs", async () => {
    const appended: { type: string; textContent: string | null; listeners: (() => void)[] }[] = [];
    const doc: ButtonDocument = {
      createElement: () => {
        const button = { type: "", textContent: null as string | null, listeners: [] as (() => void)[], addEventListener: (_e: "click", l: () => void) => void button.listeners.push(l) };
        return button;
      },
      body: { appendChild: (child: never) => void appended.push(child) },
    };
    let clicked = 0;
    addTodoButton(doc, () => void clicked++);
    expect(appended).toHaveLength(1);
    expect(appended[0]!.textContent).toBe("Print to-do stubs");
    expect(appended[0]!.type).toBe("button");
    appended[0]!.listeners.forEach((listener) => listener());
    expect(clicked).toBe(1);
  });

  test("printTodo feeds the to-do stubs out on the screen printer, and a stub can be torn off", async () => {
    const surface = createMemorySurface();
    const demo = startDemo({ surface, clock: createFakeClock(), env: {} });
    const state = await demo.printTodo();
    expect(state.kind).toBe("done");
    expect(demo.active()).toBe(demo.todo);
    expect(demo.todo.plainText.value).toContain("Milk");
    expect(demo.todo.stubs.tearPoints()).toHaveLength(3);
    const before = surface.joined().height;
    expect(demo.todo.stubs.tearOffAt(0)).toBe(true);
    expect(surface.joined().height).toBeLessThan(before);
  });
});
