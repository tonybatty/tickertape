import { describe, expect, it } from "vitest";
import { layout } from "../../src/layout/layout.js";
import { escposDriver } from "../../src/raster/escpos.js";
import { PROFILE_58MM, PROFILE_80MM, validateDeviceProfile, type DeviceProfile } from "../../src/raster/profile.js";
import { render } from "../../src/raster/render.js";
import { roundTrip } from "../../src/raster/round-trip.js";
import { expandTodo, renderTodo, todoDocument } from "../../scripts/todo-document.js";
import { checkGolden } from "../raster/golden.helpers.js";
import { parseEscpos } from "../raster/escpos-parse.js";
import { GALLERY_GOLDEN_DIR } from "./gallery.golden.test.js";

describe("to-do goldens (Requirements 7.1 to 7.3)", () => {
  it("holds three stubs, each with a tear cut above and below, and four tear cuts in all", () => {
    const parts = todoDocument().parts as { name: string; style?: string; big?: boolean }[];
    const stubs = parts.flatMap((part, index) => (part.name === "stub" ? [index] : []));
    expect(stubs).toHaveLength(3);
    for (const index of stubs) {
      expect(parts[index]!.big).toBe(true);
      expect(parts[index - 1]).toEqual({ name: "cut", style: "tear" });
      expect(parts[index + 1]).toEqual({ name: "cut", style: "tear" });
    }
    expect(parts.filter((part) => part.name === "cut")).toHaveLength(4);
  });

  for (const [name, device] of [["todo-58mm", PROFILE_58MM], ["todo-80mm", PROFILE_80MM]] as const) {
    it(`${name} equals its golden image dot for dot`, () => {
      const drawn = renderTodo(device.printer);
      expect(drawn.ok, drawn.ok ? "" : `${drawn.step}: ${drawn.message}`).toBe(true);
      if (!drawn.ok) return;
      const result = checkGolden(name, drawn.bitmap, GALLERY_GOLDEN_DIR);
      expect(result.ok, result.ok ? "" : result.message).toBe(true);
    });
  }

  // Feature: stub-additions, Property 13: To-do stubs and a tear between them work on any printer
  it("Property 13: To-do stubs and a tear between them work on any printer", () => {
    const none: DeviceProfile = { ...PROFILE_58MM, name: "no-cutter", driver: "escpos-raster", cutter: "none" };
    for (const device of [{ ...PROFILE_58MM, driver: "escpos-raster" as const }, { ...PROFILE_80MM, driver: "escpos-raster" as const }, none]) {
      const checked = validateDeviceProfile(device);
      if (!checked.ok) throw new Error(checked.error.message);
      expect(checked.profile.printer.partialCut).toBe(false);
      const expanded = expandTodo(device.printer);
      if (!expanded.ok) throw new Error(expanded.message);
      const laid = layout(expanded.document, device.printer);
      if (!laid.ok) throw new Error(laid.message);
      const drawn = render(laid.page, device.printer);
      if (!drawn.ok) throw new Error(drawn.error.message);
      const job = { receipts: [drawn.bitmap] };
      const encoded = escposDriver.encode(job, checked.profile);
      if (!encoded.ok) throw new Error(encoded.error.message);
      const cuts = parseEscpos(encoded.outputs[0]!).filter((command) => command.type === "cut");
      expect(cuts).toHaveLength(device.cutter === "none" ? 0 : 1);
      expect(roundTrip(escposDriver, job, checked.profile)).toEqual({ ok: true });
    }
  });
});
