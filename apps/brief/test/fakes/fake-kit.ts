import { realKit, type Kit } from "../../src/kit.js";
import type { Capabilities } from "../../src/receipt/types.js";

/** The real kit, with any name replaced, for example an `expand` that throws. */
export function fakeKit(overrides: Partial<Kit> = {}): Kit {
  return { ...realKit, ...overrides };
}

export const CAPS_NONE: Capabilities = { bigStub: false, tearCut: false, partialCut: false };
export const CAPS_ALL: Capabilities = { bigStub: true, tearCut: true, partialCut: true };
