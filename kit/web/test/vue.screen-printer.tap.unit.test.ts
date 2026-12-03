import type { VNode } from "vue";
import { describe, expect, test } from "vitest";
import { SCREEN_TEXT, paperGeometry, stubAtRow } from "../src/index.js";
import { ScreenPrinter } from "../src/vue/index.js";

/** Runs the Control's setup with a stub context, and returns its tree and what it emitted. */
function mount(props: Record<string, unknown>): { root: VNode; emitted: unknown[][] } {
  const emitted: unknown[][] = [];
  const setup = (ScreenPrinter as unknown as { setup: (p: unknown, c: unknown) => () => VNode }).setup;
  const full = { surfaceReady: false, plainText: "", text: SCREEN_TEXT, printer: null, paper: null, stubText: { tearStubButton: "Tear off stub {n} of {count}" }, ...props };
  const render = setup(full, { emit: (...args: unknown[]) => void emitted.push(args), attrs: {}, slots: {}, expose: () => {} });
  return { root: render(), emitted };
}

const paperOf = (root: VNode): VNode => (root.children as VNode[])[1]!;

describe("a tap on the paper (Requirement 5.8)", () => {
  const marks = [
    { style: "tear" as const, row: 100 },
    { style: "tear" as const, row: 400 },
  ];
  const paper = { widthDots: 384, paperMm: 58, dotsPerMm: 8 };
  // 768 CSS pixels at a device pixel ratio of 1 gives a scale of 2 device pixels a dot.
  const target = { clientWidth: 768, getBoundingClientRect: () => ({ top: 50 }) };
  const scale = paperGeometry(384, 58, 8, 768).scale;

  test("turns the tap into a dot row, asks stubAtRow, then tears off that stub, once and in that order", () => {
    const log: string[] = [];
    const printer = {
      tearPoints: () => {
        log.push("tearPoints");
        return marks;
      },
      tearOffAt: (index: number) => {
        log.push(`tearOffAt ${index}`);
        return true;
      },
    };
    const { root, emitted } = mount({ printer, paper });
    const row = 450;
    const onClick = paperOf(root).props!["onClick"] as (event: unknown) => void;
    log.length = 0;
    onClick({ clientY: 50 + (row * 1) / scale, currentTarget: target });
    const index = stubAtRow(marks, row);
    expect(index).toBe(1);
    expect(log).toEqual(["tearPoints", `tearOffAt ${index}`]);
    expect(emitted).toContainEqual(["tearStub", 1]);
  });

  test("a tap above the first mark tears nothing and emits no tearStub", () => {
    const calls: number[] = [];
    const printer = { tearPoints: () => marks, tearOffAt: (index: number) => calls.push(index) > 0 };
    const { root, emitted } = mount({ printer, paper });
    (paperOf(root).props!["onClick"] as (event: unknown) => void)({ clientY: 50 + 10 / scale, currentTarget: target });
    expect(calls).toEqual([]);
    expect(emitted.some(([name]) => name === "tearStub")).toBe(false);
    expect(emitted).toContainEqual(["skip"]);
  });
});
