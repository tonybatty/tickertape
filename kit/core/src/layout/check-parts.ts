import type { ReceiptDocument } from "../types.js";
import { PART_LAYOUTERS } from "./parts.js";
import type { PathSegment } from "./types.js";

type Check = { ok: true } | { ok: false; field: string; message: string };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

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
export function checkParts(document: ReceiptDocument): Check {
  return walk(document.parts, ["parts"]);
}
