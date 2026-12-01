import type { Limits } from "../limits.js";
import { resolveLimits } from "../limits.js";
import type { PartRegistry } from "../registry.js";
import type { ReceiptDocument, ValidationError, ValidationResult } from "../result.js";
import { buildSchemas } from "../schema/parts.js";
import { SUPPORTED_VERSIONS } from "../version.js";
import { closestName } from "./suggest.js";
import { walkStructure } from "./structure.js";

/** Requirement 3.5. */
export const MAX_ERRORS = 100;

type Path = readonly (string | number)[];

interface RawIssue {
  code: string;
  path: PropertyKey[];
  message: string;
  keys?: string[];
}

function fail(errors: readonly ValidationError[]): ValidationResult {
  return { ok: false, errors: errors.slice(0, MAX_ERRORS) };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function resolve(input: unknown, path: Path): unknown {
  let current = input;
  for (const key of path) {
    if (!isObject(current)) return undefined;
    current = current[key as string];
  }
  return current;
}

function startsWith(path: Path, prefix: Path): boolean {
  return prefix.length <= path.length && prefix.every((key, i) => path[i] === key);
}

function toPath(path: readonly PropertyKey[]): Path {
  return path.map((key) => (typeof key === "number" ? key : String(key)));
}

function supportedList(): string {
  return SUPPORTED_VERSIONS.map((v) => `"${v}"`).join(", ");
}

function mapIssue(issue: RawIssue, input: unknown, registry: PartRegistry): ValidationError[] {
  const path = toPath(issue.path);
  const last = path[path.length - 1];

  if (issue.code === "unrecognized_keys") {
    const owner = resolve(input, path);
    const name = isObject(owner) ? owner["name"] : undefined;
    const definition = typeof name === "string" ? registry.get(name) : undefined;
    const candidates = definition
      ? ["name", ...definition.options.map((o) => o.name)]
      : path.length === 0
        ? ["version", "parts"]
        : [];
    return (issue.keys ?? []).map((key) => {
      const suggestion = closestName(key, candidates);
      const error: ValidationError = {
        path: [...path, key],
        message: `Unknown option "${key}"${typeof name === "string" ? ` on "${name}"` : ""}.`,
      };
      if (suggestion !== undefined) error.suggestion = suggestion;
      return error;
    });
  }

  if (path.length === 1 && last === "version") {
    const value = resolve(input, path);
    const shown = value === undefined ? "missing" : `${JSON.stringify(value) ?? String(value)}`;
    return [
      {
        path,
        message: `Unsupported version (${shown}). Supported versions: ${supportedList()}.`,
      },
    ];
  }

  // A problem with a Part's name is a problem with the Part (Requirements 3.1, 14.5, 14.6).
  if (last === "name") {
    const partPath = path.slice(0, -1);
    const name = resolve(input, partPath);
    const value = isObject(name) ? name["name"] : undefined;
    if (typeof value !== "string") {
      return [{ path: partPath, message: 'A Part needs a "name" that is a string.' }];
    }
    if (registry.get(value)) {
      const message =
        value === "listItem"
          ? 'A "listItem" is only valid inside the "items" of a list.'
          : `Part "${value}" is not allowed here.`;
      return [{ path: partPath, message }];
    }
    const error: ValidationError = {
      path: partPath,
      message: `Unknown Part "${value}". Custom_Parts must be expanded before validation.`,
    };
    const suggestion = closestName(value, registry.names);
    if (suggestion !== undefined) error.suggestion = suggestion;
    return [error];
  }

  // A missing required option is reported on the Part that lacks it (Requirement 3.4).
  if (issue.code === "invalid_type" && typeof last === "string") {
    const parentPath = path.slice(0, -1);
    const parent = resolve(input, parentPath);
    if (isObject(parent) && !Array.isArray(parent) && !(last in parent)) {
      return [{ path: parentPath, message: `Missing required option "${last}".` }];
    }
  }

  // Problems inside Image_Data belong to the image Part (Requirements 6.2 to 6.5).
  for (let k = path.length - 1; k >= 0; k--) {
    const owner = resolve(input, path.slice(0, k));
    const name = isObject(owner) ? owner["name"] : undefined;
    const definition = typeof name === "string" ? registry.get(name) : undefined;
    const option = definition?.options.find((o) => o.name === path[k]);
    if (option?.kind.kind === "imageData") {
      return [{ path: path.slice(0, k), message: issue.message }];
    }
  }

  return [{ path, message: issue.message }];
}

/**
 * Checks `input` against the registry and Limits. Returns a result for every
 * input and never throws (Requirement 3.8).
 */
export function validate(
  input: unknown,
  registry: PartRegistry,
  limits?: Partial<Limits>,
): ValidationResult {
  try {
    const resolved = resolveLimits(limits);
    if (!resolved.ok) return fail(resolved.errors);

    if (!isObject(input) || Array.isArray(input)) {
      return fail([{ path: [], message: "A Receipt_Document must be an object." }]);
    }

    const structure = walkStructure(input, registry, resolved.limits);
    // Schema parsing would loop on a cycle, so stop here.
    if (structure.cyclic) return fail(structure.errors);

    let parseErrors: ValidationError[] = [];
    let succeeded: ReceiptDocument | undefined;
    try {
      const schemas = buildSchemas(registry, resolved.limits);
      const result = schemas.root.safeParse(input);
      if (result.success) {
        succeeded = result.data as ReceiptDocument;
      } else {
        parseErrors = result.error.issues
          .flatMap((issue) => mapIssue(issue as unknown as RawIssue, input, registry))
          .filter((error) => !structure.pruned.some((cut) => startsWith(error.path, cut)));
      }
    } catch (error) {
      // Input nested deeply enough to overflow the parser. The structure walk
      // has already said why; without it, report the failure itself.
      if (structure.errors.length === 0) throw error;
    }

    const errors = [...structure.errors, ...parseErrors];
    if (errors.length === 0 && succeeded) return { ok: true, document: succeeded };
    if (errors.length === 0) {
      return fail([{ path: [], message: "The document could not be validated." }]);
    }
    return fail(errors);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return fail([{ path: [], message: `The document could not be read: ${reason}` }]);
  }
}
