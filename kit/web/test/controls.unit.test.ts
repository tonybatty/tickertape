import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CURRENT_VERSION, type ReceiptDocument } from "@tickertape/core";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, type Component, type VNode } from "vue";
import { describe, expect, test, vi } from "vitest";
import { MUNBYN_ITPP047, SCREEN_TEXT, controlsVisible, mergeText, readerLines, type UsbLike } from "../src/index.js";
import { PaperPicker, PrintButton, PrinterConnect, SaveBytes, SavePng, ScreenPrinter, usePrinting } from "../src/vue/index.js";
import { createFakeClock } from "./fake-clock.js";
import { createFakeUsb } from "./fake-usb.js";
import { createGatedClock } from "./gated-clock.js";
import { createMemorySurface } from "./memory-surface.js";

// Feature: browser-printing, Property 29: A tap with nothing feeding does nothing
// The USB half: finishFeed returns false and does nothing when the Transport in use is the Usb_Transport.
// Feature: browser-printing, Property 32: The text copy is there before the paper moves and does not change
// The Control half: ScreenPrinter holds every line of plainText in an animated, a skipped and a reduced-motion state.

const text = mergeText({});

const document: ReceiptDocument = {
  version: CURRENT_VERSION,
  parts: ["Milk", "Bread", "Eggs", "Tea"].map((line) => ({ name: "textLine", text: [{ text: line, bold: false }] })),
} as unknown as ReceiptDocument;

/** Runs the setup of a Control with a stub context and returns its vnode tree and the emit calls. */
function tree(component: Component, props: Record<string, unknown>): { root: VNode; emitted: [string, ...unknown[]][] } {
  const emitted: [string, ...unknown[]][] = [];
  const setup = (component as unknown as { setup: (p: unknown, c: unknown) => () => VNode }).setup;
  const render = setup(props, { emit: (...args: [string, ...unknown[]]) => void emitted.push(args), attrs: {}, slots: {}, expose: () => {} });
  return { root: render(), emitted };
}

/** Every vnode below `node` (and `node` itself) that has the given prop. */
function withProp(node: unknown, prop: string, found: VNode[] = []): VNode[] {
  if (Array.isArray(node)) {
    for (const child of node) withProp(child, prop, found);
  } else if (typeof node === "object" && node !== null) {
    const vnode = node as VNode;
    if (vnode.props && prop in vnode.props) found.push(vnode);
    withProp(vnode.children, prop, found);
  }
  return found;
}

const call = (vnode: VNode, prop: string, ...args: unknown[]): void => void (vnode.props![prop] as (...a: unknown[]) => void)(...args);

describe("Control events", () => {
  test("PrintButton emits print", () => {
    const { root, emitted } = tree(PrintButton, { job: { kind: "idle" }, text });
    call(withProp(root, "onClick")[0]!, "onClick");
    expect(emitted).toEqual([["print"]]);
  });

  test("PrinterConnect emits connect and connectAny", () => {
    const { root, emitted } = tree(PrinterConnect, { visible: true, afterCancel: true, text });
    const buttons = withProp(root, "onClick");
    expect(buttons).toHaveLength(2);
    call(buttons[0]!, "onClick");
    call(buttons[1]!, "onClick");
    expect(emitted).toEqual([["connect"], ["connectAny"]]);
  });

  test("SavePng and SaveBytes emit save", () => {
    for (const component of [SavePng, SaveBytes]) {
      const { root, emitted } = tree(component, { visible: true, stopped: true, text });
      call(withProp(root, "onClick")[0]!, "onClick");
      expect(emitted).toEqual([["save"]]);
    }
  });

  test("PaperPicker emits change with the new paper and width", () => {
    const { root, emitted } = tree(PaperPicker, { paperMm: 80, printWidth: 576, text });
    const selects = withProp(root, "onChange");
    expect(selects).toHaveLength(2);
    call(selects[0]!, "onChange", { target: { value: "58" } });
    call(selects[1]!, "onChange", { target: { value: "512" } });
    expect(emitted).toEqual([
      ["change", { paperMm: 58, printWidth: 576 }],
      ["change", { paperMm: 80, printWidth: 512 }],
    ]);
  });

  test("a change that is not an offered value emits nothing", () => {
    const { root, emitted } = tree(PaperPicker, { paperMm: 80, printWidth: 576, text });
    for (const select of withProp(root, "onChange")) call(select, "onChange", { target: { value: "7" } });
    expect(emitted).toEqual([]);
  });

  test("before the first Slip PrinterConnect shows where USB printing works, and renders nothing where it does not (printer-settings, Requirement 1.1)", async () => {
    const visible = controlsVisible({ receiptShown: false, canPrint: true, job: { kind: "idle" }, slipExists: false, developer: false });
    expect(visible.PrinterConnect).toBe(true);
    const out = await renderToString(createSSRApp(PrinterConnect, { visible: visible.PrinterConnect, afterCancel: false, text }));
    expect(out).toContain("Connect a printer");
    const none = controlsVisible({ receiptShown: false, canPrint: false, job: { kind: "idle" }, slipExists: false, developer: false });
    expect(await renderToString(createSSRApp(PrinterConnect, { visible: none.PrinterConnect, afterCancel: false, text }))).not.toContain("button");
  });

  test("the ScreenPrinter click handler emits skip and adds no button and no text", async () => {
    const { root, emitted } = tree(ScreenPrinter, { surfaceReady: false, plainText: "Milk", text });
    // The paper's tap only.
    const taps = withProp(root, "onClick");
    expect(taps).toHaveLength(1);
    call(taps[0]!, "onClick", {});
    expect(emitted).toEqual([["skip"]]);
    const out = await renderToString(createSSRApp(ScreenPrinter, { surfaceReady: false, plainText: "Milk", text }));
    expect(out).not.toContain("<button");
    expect(out).not.toContain("sound");
    for (const word of ["skip", "Skip", "Tap"]) expect(out).not.toContain(word);
    expect(out).not.toMatch(/\btap\b/);
  });

  test("the ScreenPrinter hands the paper element up once, when it is mounted", () => {
    const { root, emitted } = tree(ScreenPrinter, { surfaceReady: false, plainText: "Milk", text });
    const refs = withProp(root, "ref");
    expect(refs).toHaveLength(1);
    const element = { tag: "div" };
    const ref = refs[0]!.props!.ref as (el: unknown) => void;
    ref(null);
    ref(element);
    ref(element);
    expect(emitted).toEqual([["surface", element]]);
  });
});

function printing(o: { clock: ReturnType<typeof createGatedClock> | ReturnType<typeof createFakeClock>; reducedMotion?: () => boolean; usb?: UsbLike }) {
  const surface = createMemorySurface();
  const hook = usePrinting({
    document,
    profile: MUNBYN_ITPP047,
    appName: "unit-test",
    env: { usb: o.usb, isSecureContext: o.usb !== undefined },
    surface: () => surface,
    clock: o.clock,
    ...(o.reducedMotion !== undefined ? { reducedMotion: o.reducedMotion } : {}),
  });
  return { hook, surface };
}

/** Lets pending promise work run, without a timer. */
async function settle(until: () => boolean): Promise<void> {
  for (let i = 0; i < 5000 && !until(); i++) await Promise.resolve();
  if (!until()) throw new Error("The condition was not reached.");
}

describe("usePrinting", () => {
  test("a skip becomes finishFeed on the Screen_Printer over a Memory_Surface and a clock that never settles", async () => {
    const clock = createGatedClock();
    const { hook, surface } = printing({ clock });
    const job = hook.print();
    await settle(() => clock.sleeps.length > 0);
    expect(hook.finishFeed()).toBe(true);
    expect(hook.finishFeed()).toBe(false);
    await job;
    expect(hook.job.value).toEqual({ kind: "done" });
    expect(surface.joined().height).toBeGreaterThan(0);
    expect(hook.finishFeed()).toBe(false);
  });

  test("Property 29: finishFeed returns false and does nothing when the Transport in use is the Usb_Transport", async () => {
    const clock = createFakeClock();
    // A printer the kit knows, so Print does not wait for the paper question (printer-settings spec).
    const fake = createFakeUsb({ devices: [{ vendorId: 0x04b8, productId: 1, interfaceClass: 7, known: true, productName: "ITPP047" }], chooser: "pick-first", claim: "ok", clock });
    const { hook, surface } = printing({ clock, usb: fake.usb });
    await hook.connect();
    // A connection prints nothing (print-controls spec, Requirement 1.1).
    expect(fake.received().length).toBe(0);
    const job = hook.print();
    expect(hook.finishFeed()).toBe(false);
    await job;
    expect(hook.job.value).toEqual({ kind: "done" });
    const callsBefore = [...surface.calls];
    expect(hook.finishFeed()).toBe(false);
    expect(surface.calls).toEqual(callsBefore);
    // The next print also goes to the printer, and a tap still does nothing.
    const again = hook.print();
    expect(hook.finishFeed()).toBe(false);
    await again;
  });

  test("a cancelled chooser leaves the screen in use and asks for the any-device button", async () => {
    const clock = createFakeClock();
    const fake = createFakeUsb({ devices: [], chooser: "cancel", claim: "ok", clock });
    const { hook } = printing({ clock, usb: fake.usb });
    await hook.print();
    expect(hook.receiptShown.value).toBe(true);
    await hook.connect();
    expect(hook.job.value).toEqual({ kind: "no-printer-chosen" });
    expect(hook.afterCancel.value).toBe(true);
  });

  test("it passes the reducedMotion function it is given, unchanged", async () => {
    const reduced = vi.fn(() => true);
    const clock = createFakeClock();
    const { hook } = printing({ clock, reducedMotion: reduced });
    await hook.print();
    expect(reduced).toHaveBeenCalledTimes(1);
    expect(clock.sleeps).toEqual([]);
  });

  test("no file under src/vue/ imports browserReducedMotion or anything from src/dom/", () => {
    const dir = new URL("../src/vue/", import.meta.url).pathname;
    const files = readdirSync(dir).filter((name) => name.endsWith(".ts"));
    expect(files.length).toBeGreaterThan(0);
    for (const name of files) {
      const code = readFileSync(join(dir, name), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
      expect(code, name).not.toContain("browserReducedMotion");
      expect(code, name).not.toMatch(/from "[^"]*\/dom(\/[^"]*)?"/);
    }
  });

  test("Property 32: the text copy holds every line in an animated, a skipped and a reduced-motion state", async () => {
    const lines = async (hook: ReturnType<typeof printing>["hook"]): Promise<string[]> => {
      const rendered = await renderToString(createSSRApp(ScreenPrinter, { surfaceReady: true, plainText: hook.plainText.value, text }));
      const wanted = readerLines(hook.plainText.value, SCREEN_TEXT);
      for (const line of wanted) expect(rendered).toContain(line);
      return wanted;
    };

    const animated = printing({ clock: createFakeClock() });
    await animated.hook.print();

    const gated = createGatedClock();
    const skipped = printing({ clock: gated });
    const job = skipped.hook.print();
    await settle(() => gated.sleeps.length > 0);
    skipped.hook.finishFeed();
    await job;

    const reduced = printing({ clock: createFakeClock(), reducedMotion: () => true });
    await reduced.hook.print();

    const a = await lines(animated.hook);
    expect(a.join("\n")).toContain("Milk");
    expect(await lines(skipped.hook)).toEqual(a);
    expect(await lines(reduced.hook)).toEqual(a);
  });

  test("saving hands the Slip to the Downloader, and refuses before there is one", async () => {
    const downloads: { name: string; bytes: number }[] = [];
    const surface = createMemorySurface();
    const hook = usePrinting({
      document,
      profile: MUNBYN_ITPP047,
      appName: "unit-test",
      env: {},
      surface: () => surface,
      clock: createFakeClock(),
      downloader: { download: (name, _mime, bytes) => void downloads.push({ name, bytes: bytes.length }) },
      now: () => new Date(Date.UTC(2026, 11, 2)),
    });
    expect(hook.saveBytes().ok).toBe(false);
    await hook.print();
    expect(hook.saveBytes().ok).toBe(true);
    expect(hook.savePng().ok).toBe(true);
    expect(downloads.map((d) => d.name)).toEqual(["tickertape-2026-12-02-80mm.escpos", "tickertape-2026-12-02-80mm.png"]);
  });

  test("setPaper changes the profile and keeps it under the shared printer key", async () => {
    const store = new Map<string, string>();
    const surface = createMemorySurface();
    const hook = usePrinting({
      document,
      profile: MUNBYN_ITPP047,
      appName: "unit-test",
      env: {},
      surface: () => surface,
      clock: createFakeClock(),
      storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    });
    hook.setPaper(58, 384);
    expect(hook.profile.value.web.paperMm).toBe(58);
    expect(hook.profile.value.printer.printHeadWidth).toBe(384);
    expect(JSON.parse(store.get("tickertape:printer:1")!)).toMatchObject({ paperMm: 58, printWidth: 384 });
  });

  test("a page already open uses the paper another page set, at its next print", async () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    const make = (appName: string) =>
      usePrinting({ document, profile: MUNBYN_ITPP047, appName, env: {}, surface: () => createMemorySurface(), clock: createFakeClock(), storage });
    const open = make("stories");
    const other = make("paper");
    expect(open.profile.value.printer.printHeadWidth).toBe(576);
    other.setPaper(58, 384);
    await open.print();
    expect(open.profile.value.web.paperMm).toBe(58);
    expect(open.profile.value.printer.printHeadWidth).toBe(384);
  });
});
