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
const lampOf = (root: VNode): VNode => (kids(root)[0]!.children as VNode[]).find((k) => String(k.props?.["class"]).includes("tt-press-lamp"))!;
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
        const [, proof, reader, ...rest] = kids(root);
        expect(String(proof!.props?.["class"])).toBe("tt-paper");
        expect(typeof proof!.props?.["onClick"]).toBe("function");
        expect(reader!.props?.["role"]).toBe("region");
        // The tear buttons sit in one row (printer-finish, Requirement 7).
        const buttons = ((rest[0]?.children ?? []) as VNode[]).filter((k) => k.type === "button");
        expect(buttons).toHaveLength(surfaceReady ? 2 : 1);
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

// Feature: no-sound. Property 2: no sound control (Requirements 1.1, 1.2).
describe("no sound control", () => {
  const classes = (root: VNode): string[] => kids(root).map((k) => String(k.props?.["class"] ?? k.type));

  test("the children are the body, the paper, the reader text, then the tear buttons, and the body has no tear bar", () => {
    const printer = { tearPoints: () => [{ style: "tear" as const, row: 10 }], tearOffAt: () => true };
    const root = mount({ printer, surfaceReady: true });
    // Feature: printer-stop, Property 1 (Requirement 1).
    expect(classes(kids(root)[0]!)).not.toContain("tt-press-lip");
    expect(classes(root)).toEqual(["tt-press-body", "tt-paper", "tt-reader-text", "tt-press-tears"]);
    // Feature: printer-finish, Property 4 (Requirement 7): every tear button is in the one row, in the shared secondary style.
    const row = kids(root)[3]!.children as VNode[];
    expect(row.map((k) => String(k.props?.["class"]))).toEqual(["tt-button tt-button--secondary tt-tear-stub", "tt-button tt-button--secondary"]);
  });

  test("no child names sound, with any props", () => {
    for (const props of [{}, { job: { kind: "drawing" } }, { feeding: true, cut: true }, { surfaceReady: true }]) {
      expect(JSON.stringify(classes(mount(props))).toLowerCase()).not.toContain("sound");
    }
  });
});

// Feature: desk-printer. Property 2: the parts (Requirements 3.1, 3.3, 3.4).
describe("the body parts", () => {
  test("the plate reads Tickertape, the Feed key is aria-hidden and not a button, and the lamp keeps its words", () => {
    const parts = kids(mount({}))[0]!.children as VNode[];
    const named = (cls: string): VNode => parts.find((k) => String(k.props?.["class"]) === cls)!;
    expect(text(named("tt-press-plate"))).toBe("Tickertape");
    const key = named("tt-press-key");
    expect(key.type).toBe("span");
    expect(key.props?.["aria-hidden"]).toBe("true");
    expect(text((key.children as VNode[])[0]!)).toBe("Feed");
    expect(parts.some((k) => k.type === "button")).toBe(false);
    const band = named("tt-press-band");
    expect((band.children as VNode[]).map((k) => k.props?.["class"])).toEqual(["tt-press-screw", "tt-press-screw"]);
  });
});
