import { createBuilder } from "../../src/builder.js";
import type { Limits } from "../../src/limits.js";
import type { ValidationResult } from "../../src/result.js";
import type { GeneratedDocument, PartInstance } from "./arbitraries.js";

type Loose = (options?: Record<string, unknown>) => unknown;

/**
 * Builds one Part from its generated options with the Builder. Nested Parts in
 * `children`, `items` and `variants` are passed as plain data, which the
 * Builder checks along with the rest.
 */
export function buildFrom(
  limits: Partial<Limits> | undefined,
  part: PartInstance,
): { ok: boolean; part?: PartInstance } {
  const builder = createBuilder(limits) as unknown as Record<string, Loose>;
  const { name, ...options } = part;
  const make = builder[name];
  if (!make) throw new Error(`The Builder has no function for "${name}".`);
  return make(options) as { ok: boolean; part?: PartInstance };
}

/** Builds every top-level Part of `doc` and assembles them with `document`. */
export function rebuildDocument(
  doc: GeneratedDocument,
  limits?: Partial<Limits>,
): ValidationResult {
  const builder = createBuilder(limits) as unknown as {
    document(parts: unknown[], options?: { version?: string }): ValidationResult;
  };
  const built = doc.parts.map((part) => buildFrom(limits, part));
  return builder.document(built);
}
