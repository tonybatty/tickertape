import { CURRENT_VERSION, type DeviceProfile } from "@tickertape/core";
import type { Kit } from "../kit.js";
import type { Capabilities } from "./types.js";

// Capabilities are found by trying. The app never names an export that only `stub-additions` adds.

const plain = (text: string) => ({ name: "textLine", text: [{ text, bold: false }] });

function accepts(kit: Kit, profile: DeviceProfile, parts: unknown[]): { ok: boolean; items: readonly { kind: string; style?: unknown }[] } {
  try {
    const parsed = kit.contextFor(profile.printer);
    if (!parsed.ok) return { ok: false, items: [] };
    const expanded = kit.expand(
      { version: CURRENT_VERSION, parts },
      kit.componentParts(kit.everydaySkin),
      kit.standardRegistry,
      undefined,
      parsed.context,
    );
    if (!expanded.ok) return { ok: false, items: [] };
    const laid = kit.layout(expanded.document as never, profile.printer);
    if (!laid.ok) return { ok: false, items: [] };
    return { ok: true, items: laid.page.placedItems as never };
  } catch {
    return { ok: false, items: [] };
  }
}

export function detectCapabilities(kit: Kit, profile: DeviceProfile): Capabilities {
  const title = "abcdefgh ".repeat(7).slice(0, 60);
  const bigStub = accepts(kit, profile, [{ name: "stub", title, big: true }]).ok;
  const tear = accepts(kit, profile, [plain("one"), { name: "cut", style: "tear" }, plain("two")]);
  // A kit that accepts the style and still lays out a full cut gives false.
  const tearCut = tear.ok && tear.items.some((i) => i.kind === "cut" && i.style === "tear");
  const partialCut =
    tearCut && (profile.printer as { partialCut?: boolean }).partialCut === true && accepts(kit, profile, [plain("one"), { name: "cut", style: "partial" }, plain("two")]).ok;
  return { bigStub, tearCut, partialCut };
}
