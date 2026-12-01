import type { ReceiptDocument } from "../types.js";
import { PART_LAYOUTERS } from "./parts.js";
import type { NormalizedProfile, PathSegment } from "./types.js";

type Check = { ok: true } | { ok: false; field: string; message: string };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** The first cut of style partial, in document order, as a failure. */
function firstPartial(parts: unknown, path: readonly PathSegment[]): Check {
  if (!Array.isArray(parts)) return { ok: true };
  for (let i = 0; i < parts.length; i++) {
    const part: unknown = parts[i];
    if (!isRecord(part)) continue;
    const here = [...path, i];
    if (part["name"] === "cut" && part["style"] === "partial") {
      const where = here.join(".");
      return {
        ok: false,
        field: `${where}.style`,
        message: `The cut at ${where} asks for a partial cut, but this printer profile does not say it can make one. Use style "tear", or set partialCut to true for a printer that can.`,
      };
    }
    for (const key of ["children", "items", "variants"]) {
      const found = firstPartial(part[key], [...here, key]);
      if (!found.ok) return found;
    }
  }
  return { ok: true };
}

function walk(parts: unknown, path: readonly PathSegment[]): Check {
  if (!Array.isArray(parts)) return { ok: true };
  for (let i = 0; i < parts.length; i++) {
    const part: unknown = parts[i];
    const here = [...path, i];
    const name = isRecord(part) ? part["name"] : undefined;
    if (typeof name !== "string" || !Object.hasOwn(PART_LAYOUTERS, name)) {
      const where = here.join(".");
      return { ok: false, field: where, message: `Unknown Part name "${String(name)}" at ${where}.` };
    }
    if (!isRecord(part)) continue;
    for (const key of ["children", "items", "variants"]) {
      const found = walk(part[key], [...here, key]);
      if (!found.ok) return found;
    }
  }
  return { ok: true };
}

/**
 * Looks at every Part before layout starts: top-level `parts`, then `children`,
 * list `items` and `variants` at any depth. The first name with no layouter
 * fails by Path, so layout never treats such a Part as an empty container.
 */
export function checkParts(document: ReceiptDocument, profile?: NormalizedProfile): Check {
  const names = walk(document.parts, ["parts"]);
  if (!names.ok || profile === undefined || profile.partialCut) return names;
  return firstPartial(document.parts, ["parts"]);
}
