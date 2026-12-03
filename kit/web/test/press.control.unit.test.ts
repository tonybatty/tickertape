import fc from "fast-check";
import type { VNode } from "vue";
import { describe, expect, test } from "vitest";
import { SCREEN_TEXT, type JobState } from "../src/index.js";
import { ScreenPrinter } from "../src/vue/index.js";

// Feature: press-on-screen. Properties 1, 2 and 3.

/** Runs the Control's setup with a stub context, as the other Control tests do. */
function mount(props: Record<string, unknown>): VNode {
  const setup = (ScreenPrinter as unknown as { setup: (p: unknown, c: unknown) => () => VNode }).setup;
  const full = { surfaceReady: false, plainText: "Line one", text: SCREEN_TEXT, printer: null, paper: null, stubText: { tearStubButton: "Tear off stub {n} of {count}" }, ...props };
  return setup(full, { emit: () => {}, attrs: {}, slots: {}, expose: () => {} })();
}

const kids = (root: VNode): VNode[] => root.children as VNode[];
const lampOf = (root: VNode): VNode => kids(root).find((k) => String(k.props?.["class"]).includes("tt-press-lamp"))!;
const text = (node: VNode): string => String(node.children);

const jobs: fc.Arbitrary<JobState> = fc.oneof(
  fc.constant<JobState>({ kind: "idle" }),
  fc.constant<JobState>({ kind: "drawing" }),
  fc.record({ kind: fc.constant("sending" as const), accepted: fc.nat(5), total: fc.integer({ min: 6, max: 20 }) }),
  fc.constant<JobState>({ kind: "done" }),
  fc.constant<JobState>({ kind: "failed", reason: "unplugged" }),
  fc.constant<JobState>({ kind: "no-printer-chosen" }),
);

describe("Property 1: the Lamp follows the job", () => {
  test("drawing and sending read PRINTING, every other state and no job read READY", () => {
    fc.assert(
      fc.property(jobs, (job) => {
        const lamp = lampOf(mount({ job }));
        const busy = job.kind === "drawing" || job.kind === "sending";
        expect(lamp.props?.["data-lamp"]).toBe(busy ? "printing" : "ready");
        expect(text(lamp)).toBe(busy ? "PRINTING" : "READY");
      }),
      { numRuns: 100 },
    );
    expect(text(lampOf(mount({})))).toBe("READY");
  });
});

describe("Property 2: the API is stable", () => {
  test("the Proof is the first child with a click handler, and the text copy and tear buttons stay", () => {
    fc.assert(
      fc.property(fc.option(jobs, { nil: undefined }), fc.boolean(), fc.boolean(), (job, haunt, surfaceReady) => {
        const printer = { tearPoints: () => [{ style: "tear" as const, row: 10 }], tearOffAt: () => true };
        const root = mount({ ...(job === undefined ? {} : { job }), haunt, surfaceReady, printer });
        const [proof, reader, ...rest] = kids(root);
        expect(String(proof!.props?.["class"])).toBe("tt-paper");
        expect(typeof proof!.props?.["onClick"]).toBe("function");
        expect(reader!.props?.["role"]).toBe("region");
        expect(rest.filter((k) => k.type === "button")).toHaveLength(surfaceReady ? 3 : 2);
        expect(String(root.props?.["class"])).toContain("tt-screen-printer");
      }),
      { numRuns: 100 },
    );
  });
});

describe("Property 3: haunt only changes the Room", () => {
  test("data-haunt is on for true and off for false or absent, and the rest of the tree is equal", () => {
    const strip = (root: VNode): unknown => ({ ...root.props, "data-haunt": undefined });
    expect(mount({ haunt: true }).props?.["data-haunt"]).toBe("on");
    expect(mount({ haunt: false }).props?.["data-haunt"]).toBe("off");
    expect(mount({}).props?.["data-haunt"]).toBe("off");
    expect(strip(mount({ haunt: true }))).toEqual(strip(mount({ haunt: false })));
    expect(kids(mount({ haunt: true })).map((k) => k.type)).toEqual(kids(mount({ haunt: false })).map((k) => k.type));
  });
});

// Feature: printer-sound. Property 10: the plate (Requirements 1.1, 1.2, 1.6, 1.7, 1.8).
describe("the sound plate", () => {
  const sound = (on: boolean) => {
    const state = { enabled: { value: on } as { value: boolean }, toggles: 0, toggle: () => ((state.toggles += 1), (state.enabled.value = !state.enabled.value)) };
    return state;
  };
  const classes = (root: VNode): string[] => kids(root).map((k) => String(k.props?.["class"] ?? k.type));
  const plateOf = (root: VNode): VNode => kids(root).find((k) => String(k.props?.["class"]) === "tt-press-sound")!;

  test("the children are the paper, the reader text, the band, the lamp, the plate, then the tear buttons", () => {
    const printer = { tearPoints: () => [{ style: "tear" as const, row: 10 }], tearOffAt: () => true };
    const root = mount({ sound: sound(false), printer, surfaceReady: true });
    expect(classes(root)).toEqual(["tt-paper", "tt-reader-text", "tt-press-band", "tt-press-lamp", "tt-press-sound", "tt-tear-stub", "button"]);
  });

  test("the label and aria-pressed follow the setting, and a press switches it", () => {
    const off = sound(false);
    const plate = plateOf(mount({ sound: off }));
    expect(text(plate)).toBe("SOUND OFF");
    expect(plate.props?.["aria-pressed"]).toBe("false");
    (plate.props?.["onClick"] as () => void)();
    expect(off.toggles).toBe(1);
    const on = plateOf(mount({ sound: sound(true) }));
    expect(text(on)).toBe("SOUND ON");
    expect(on.props?.["aria-pressed"]).toBe("true");
  });

  test("sound: false draws no plate, for a page with no controls (the site)", () => {
    expect(kids(mount({ sound: false })).some((k) => String(k.props?.["class"]) === "tt-press-sound")).toBe(false);
  });

  test("the plate is there with no job, while printing, in the window and with reduced motion's finished receipt", () => {
    for (const props of [{}, { job: { kind: "drawing" } }, { window: true, cut: true }, { surfaceReady: true }]) {
      expect(plateOf(mount({ sound: sound(false), ...props }))).toBeDefined();
    }
  });
});
