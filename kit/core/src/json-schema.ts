import { z } from "zod";
import { resolveLimits, type Limits } from "./limits.js";
import type { PartRegistry } from "./registry.js";
import { buildSchemas } from "./schema/parts.js";

export type JsonSchema = Record<string, unknown>;

/**
 * The JSON Schema (draft 2020-12) for a Receipt_Document, built from the same
 * Zod schemas `validate` uses. Custom_Parts have no schema, so none appear.
 * Throws on invalid Limits, a programmer error like a bad registry.
 */
export function generateJsonSchema(
  registry: PartRegistry,
  limits?: Partial<Limits>,
): JsonSchema {
  const resolved = resolveLimits(limits);
  if (!resolved.ok) {
    throw new Error(resolved.errors.map((e) => e.message).join(" "));
  }
  const { root } = buildSchemas(registry, resolved.limits);
  // `io: "input"` describes what a caller may write, so optional keys stay optional.
  return z.toJSONSchema(root, { cycles: "ref", io: "input", unrepresentable: "any" }) as JsonSchema;
}
