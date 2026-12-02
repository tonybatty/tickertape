import { CURRENT_VERSION, PROFILE_58MM, PROFILE_80MM, pngDriver, validateDeviceProfile, type Bitmap } from "@tickertape/core";
import fc from "fast-check";

const word = fc.stringMatching(/^[A-Za-z0-9]{1,20}$/);

const part = fc.oneof(
  fc.record({ name: fc.constant("textLine"), text: fc.array(fc.record({ text: word, bold: fc.boolean() }), { minLength: 1, maxLength: 3 }) }),
  fc.record({
    name: fc.constant("tickList"),
    items: fc.array(fc.record({ text: word, done: fc.boolean() }), { minLength: 1, maxLength: 4 }),
  }),
  fc.record({ name: fc.constant("masthead"), title: word, tagline: word }),
);

/** A valid Document: a few Parts and a cut. */
export const validDocument = fc
  .array(part, { minLength: 1, maxLength: 8 })
  .map((parts) => ({ version: CURRENT_VERSION, parts: [...parts, { name: "cut" }] }));

/** A valid Document with one Part name the kit does not know, and where it sits. */
export const badPartDocument = fc
  .tuple(validDocument, fc.nat())
  .map(([document, n]) => {
    const index = n % document.parts.length;
    const parts: unknown[] = [...document.parts];
    parts.splice(index, 0, { name: "nonsuch" });
    return { document: { ...document, parts }, index };
  });

export const helloDocument = {
  version: CURRENT_VERSION,
  parts: [
    { name: "masthead", title: "Tickertape", tagline: "Hello from the kit" },
    { name: "textLine", text: [{ text: "A receipt from a test.", bold: false }] },
    { name: "tickList", items: [{ text: "Checked", done: true }] },
    { name: "cut" },
  ],
};

export const PAPERS = [
  { mm: 58, dots: 384, device: PROFILE_58MM },
  { mm: 80, dots: 576, device: PROFILE_80MM },
] as const;

/** The bitmap inside PNG bytes, read back by the kit's own PNG driver. */
export function decodePng(bytes: Uint8Array): Bitmap {
  const profile = validateDeviceProfile(PROFILE_58MM);
  if (!profile.ok) throw new Error(profile.error.message);
  const decoded = pngDriver.decode(bytes, profile.profile);
  if (!decoded.ok) throw new Error(decoded.error.message);
  return decoded.receipts[0]!.bitmap;
}
