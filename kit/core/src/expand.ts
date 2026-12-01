import type { Limits } from "./limits.js";
import { resolveLimits } from "./limits.js";
import type { PartRegistry } from "./registry.js";
import type { ValidationError, ValidationResult } from "./result.js";
import { MAX_ERRORS, validate } from "./validate/index.js";

type Path = readonly (string | number)[];

/** An app-defined Part. `expand` returns standard Parts (Requirement 8.1). */
export interface CustomPartDefinition {
  name: string;
  expand: (options: Record<string, unknown>, context?: unknown) => unknown;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function fail(errors: readonly ValidationError[]): ValidationResult {
  return { ok: false, errors: errors.slice(0, MAX_ERRORS) };
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Replaces every Custom_Part in `document` with the standard Parts its
 * definition returns, then validates the result with `validate`. Returns a
 * result for every input and never throws (Requirements 8.2 to 8.7).
 *
 * The input is not changed. Every error that comes from expanded Parts is
 * reported at the path of the Custom_Part in the input document.
 */
export function expand(
  document: unknown,
  customParts: readonly CustomPartDefinition[],
  registry: PartRegistry,
  limits?: Partial<Limits>,
  context?: unknown,
): ValidationResult {
  try {
    const resolved = resolveLimits(limits);
    if (!resolved.ok) return fail(resolved.errors);
    const { maxExpansionDepth, maxParts, maxNestingDepth } = resolved.limits;

    if (!isObject(document) || Array.isArray(document)) {
      return validate(document, registry, limits);
    }

    // A name in the registry is a standard Part, even if an app reuses it.
    const definitions = new Map<string, CustomPartDefinition>();
    for (const definition of customParts) {
      if (!registry.get(definition.name) && !definitions.has(definition.name)) {
        definitions.set(definition.name, definition);
      }
    }

    const errors: ValidationError[] = [];
    // Maps a Part that came from an expansion to the input path of its Custom_Part.
    const origins = new WeakMap<object, Path>();
    const active = new WeakSet<object>();
    let partCount = 0;

    const isCustom = (value: unknown): value is Record<string, unknown> & { name: string } =>
      isObject(value) &&
      !Array.isArray(value) &&
      typeof value["name"] === "string" &&
      definitions.has(value["name"]);

    const walkValue = (value: unknown, path: Path, depth: number, origin: Path | undefined, nesting: number): unknown => {
      if (!isObject(value)) return value;
      // Cycles and over-deep input are left for `validate` to report.
      if (active.has(value) || nesting > maxNestingDepth + 1) return value;
      active.add(value);
      try {
        if (Array.isArray(value)) return walkList(value, path, depth, origin, nesting);
        if (typeof value["name"] === "string") partCount += 1;
        const copy: Record<string, unknown> = {};
        for (const key of Object.keys(value)) {
          copy[key] = walkValue(value[key], [...path, key], depth, origin, nesting + 1);
        }
        return copy;
      } finally {
        active.delete(value);
      }
    };

    const walkList = (list: readonly unknown[], path: Path, depth: number, origin: Path | undefined, nesting: number): unknown[] => {
      const out: unknown[] = [];
      list.forEach((item, index) => {
        const itemPath = [...path, index];
        if (!isCustom(item)) {
          out.push(walkValue(item, itemPath, depth, origin, nesting + 1));
          return;
        }
        const at = origin ?? itemPath;
        const replacement = expandOne(item, at, depth);
        if (replacement) out.push(...replacement);
      });
      return out;
    };

    const expandOne = (node: Record<string, unknown> & { name: string }, at: Path, depth: number): unknown[] | undefined => {
      if (depth > maxExpansionDepth) {
        errors.push({
          path: at,
          message: `Custom_Part "${node.name}" is expanded more than ${maxExpansionDepth} levels deep.`,
        });
        return undefined;
      }
      const definition = definitions.get(node.name);
      if (!definition) return undefined;

      let returned: unknown;
      try {
        const { name: _name, ...options } = node;
        returned = context === undefined ? definition.expand(options) : definition.expand(options, context);
      } catch (error) {
        errors.push({
          path: at,
          message: `Custom_Part "${node.name}" failed to expand: ${describe(error)}`,
        });
        return undefined;
      }

      const parts = Array.isArray(returned) ? returned : [returned];
      if (!parts.every((part) => isObject(part) && !Array.isArray(part) && typeof part["name"] === "string")) {
        errors.push({
          path: at,
          message: `Custom_Part "${node.name}" must return Parts, each an object with a "name".`,
        });
        return undefined;
      }

      const result = walkList(parts, at, depth + 1, at, 1) as object[];
      for (const part of result) if (isObject(part)) origins.set(part, at);
      // The Custom_Part itself no longer counts. The count is checked here so the
      // error names the Custom_Part that pushed it over.
      if (partCount > maxParts) {
        errors.push({
          path: at,
          message: `Expanding Custom_Part "${node.name}" takes the document over the limit of ${maxParts} Parts.`,
        });
        return undefined;
      }
      return result;
    };

    const parts = document["parts"];
    let expanded: unknown = document;
    if (Array.isArray(parts)) {
      expanded = { ...document, parts: walkList(parts, ["parts"], 1, undefined, 1) };
    }

    if (errors.length > 0) return fail(errors);

    const result = validate(expanded, registry, limits);
    if (result.ok) return result;

    const seen = new Set<string>();
    const mapped: ValidationError[] = [];
    for (const error of result.errors) {
      const path = originOf(expanded, error.path, origins) ?? error.path;
      const moved = path !== error.path;
      const next: ValidationError = moved ? { path, message: error.message } : error;
      if (moved && error.suggestion !== undefined) next.suggestion = error.suggestion;
      const key = JSON.stringify([next.path, next.message]);
      if (seen.has(key)) continue;
      seen.add(key);
      mapped.push(next);
    }
    return fail(mapped);
  } catch (error) {
    return fail([{ path: [], message: `The document could not be expanded: ${describe(error)}` }]);
  }
}

/** The input path of the outermost Custom_Part whose output contains `path`. */
function originOf(root: unknown, path: Path, origins: WeakMap<object, Path>): Path | undefined {
  let current = root;
  for (let k = 0; k <= path.length; k++) {
    if (isObject(current)) {
      const origin = origins.get(current);
      if (origin) return origin;
    }
    if (k === path.length || !isObject(current)) return undefined;
    current = current[path[k] as string];
  }
  return undefined;
}
