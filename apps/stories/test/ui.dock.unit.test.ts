import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, type VNode } from "vue";
import { describe, expect, it } from "vitest";
import type { Choice } from "../src/choose.js";
import { SCREEN_TEXT } from "../src/text.js";
import { Dock } from "../src/ui/dock.js";
import { OfferNotice } from "../src/ui/offer.js";

// Validates: Requirements 2.1, 2.3, 3.1, 3.7, 4.3, 4.5, 15.3
type Setup = (props: Record<string, unknown>, ctx: { emit: (name: string, ...args: unknown[]) => void }) => () => VNode;

/** Runs the component's setup by hand and finds every button vnode in what it renders. */
function buttons(component: unknown, props: Record<string, unknown>, emit: (name: string, ...args: unknown[]) => void): VNode[] {
  const render = (component as { setup: Setup }).setup(props, { emit });
  const found: VNode[] = [];
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (typeof node !== "object" || node === null) return;
    const vnode = node as VNode;
    if (vnode.type === "button") found.push(vnode);
    walk(vnode.children);
  };
  walk(render());
  return found;
}

const event = { type: "click" };
const click = (node: VNode): void => (node.props as { onClick: (e: unknown) => void }).onClick(event);

describe("the Dock", () => {
  it("puts the heading and the switch before the keys, in the order 1, 3, 5", async () => {
    const text = await renderToString(createSSRApp({ render: () => h(Dock as never, { darkTales: true }) }));
    expect(text.indexOf("Print a story")).toBeLessThan(text.indexOf('role="switch"'));
    expect(text).toContain('aria-label="Dark tales"');
    expect(text.indexOf('role="switch"')).toBeLessThan(text.indexOf("Print a 1 minute story"));
    expect(text.indexOf("Print a 1 minute story")).toBeLessThan(text.indexOf("Print a 3 minute story"));
    expect(text.indexOf("Print a 3 minute story")).toBeLessThan(text.indexOf("Print a 5 minute story"));
    expect(text.match(/type="button"/g)).toHaveLength(4);
    expect(text).toContain("On: dark tales first.");
    const off = await renderToString(createSSRApp({ render: () => h(Dock as never, { darkTales: false }) }));
    expect(off).toContain("Off: any story can come out.");
    expect(off).toContain('aria-checked="false"');
  });

  it("emits the shelf and the new switch value", () => {
    const events: unknown[][] = [];
    const nodes = buttons(Dock, { darkTales: true, text: SCREEN_TEXT }, (...args) => events.push(args));
    expect(nodes).toHaveLength(4);
    nodes.forEach(click);
    expect(events).toEqual([["dark", false], ["shelf", 1], ["shelf", 3], ["shelf", 5]]);
  });

  it("gives the Offer one button for each Choice, and emits the Choice", () => {
    const choices: Choice[] = [
      { shelf: 3, darkTales: true, label: "Print a dark tale from the 3 minute shelf" },
      { shelf: 1, darkTales: false, label: "Print any 1 minute story" },
    ];
    const events: unknown[][] = [];
    const nodes = buttons(OfferNotice, { offer: { reason: "no-dark", title: "x.", choices } }, (...args) => events.push(args));
    nodes.forEach(click);
    expect(events).toEqual([["choose", choices[0]], ["choose", choices[1]]]);
  });
});
