import type { Limits } from "./limits.js";
import { standardRegistry } from "./parts/index.js";
import type { PartRegistry } from "./registry.js";
import type { ValidationError, ValidationResult } from "./result.js";
import type { ListItemPart, Part, StyledText } from "./types.js";
import { validate } from "./validate/index.js";
import { CURRENT_VERSION } from "./version.js";

type PartNames = (Part | ListItemPart)["name"];
type BuiltPart<N extends string> = Extract<Part | ListItemPart, { name: N }>;

/** What a Part-building function returns. Never throws (Requirement 11.3). */
export type PartBuildResult<N extends string = PartNames> =
  | { ok: true; part: BuiltPart<N> }
  | { ok: false; errors: readonly ValidationError[] };

/** A successful build. Only these are accepted as children, items, variants and document parts. */
export type BuiltOk<N extends string = PartNames> = Extract<PartBuildResult<N>, { ok: true }>;

type Text = StyledText | string;

type OptionInput<P extends { name: string }, K extends keyof P> = K extends "children"
  ? readonly BuiltOk<Part["name"]>[]
  : K extends "items"
    ? readonly BuiltOk<"listItem">[]
    : K extends "variants"
      ? readonly BuiltOk<P["name"]>[]
      : K extends "rows" | "headerRows" | "footerRows"
        ? readonly (readonly Text[])[]
        : NonNullable<P[K]> extends StyledText
          ? Text
          : P[K];

type OptionalKeys<P> = {
  [K in keyof P]-?: {} extends Pick<P, K> ? K : never;
}[keyof P];
type RequiredKeys<P> = Exclude<keyof P, OptionalKeys<P> | "name">;

/** The options of a Part as the Builder takes them: plain strings stand for Styled_Text. */
export type BuilderOptions<P extends { name: string }> = {
  [K in RequiredKeys<P>]: OptionInput<P, K>;
} & {
  [K in Exclude<OptionalKeys<P>, "name">]?: OptionInput<P, K> | undefined;
};

type HasRequired<O> = [keyof O] extends [never]
  ? false
  : {} extends O
    ? false
    : true;

type PartFunction<N extends PartNames> = HasRequired<BuilderOptions<BuiltPart<N>>> extends true
  ? (options: BuilderOptions<BuiltPart<N>>) => PartBuildResult<N>
  : (options?: BuilderOptions<BuiltPart<N>>) => PartBuildResult<N>;

export type Builder = {
  readonly [N in PartNames]: PartFunction<N>;
} & {
  /** Validates the whole tree with the current version unless `version` is given. */
  document(parts: readonly BuiltOk<Part["name"]>[], options?: { version?: string }): ValidationResult;
};

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function plain(text: string): StyledText {
  return [{ text, bold: false }];
}

/** Drops keys whose value is `undefined`, at any depth of plain objects (Requirement 4.3). */
function strip(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(strip);
  if (!isRecord(value)) return value;
  const out: Json = {};
  for (const [key, inner] of Object.entries(value)) {
    if (inner !== undefined) out[key] = strip(inner);
  }
  return out;
}

interface Collected {
  value: unknown;
  errors: ValidationError[];
}

function isResult(value: unknown): value is { ok: boolean; part?: unknown; errors?: unknown } {
  return isRecord(value) && typeof value["ok"] === "boolean" && ("part" in value || "errors" in value);
}

/** Replaces build results with their Parts. A failed result reports its errors under `path`. */
function unwrap(list: unknown, path: (string | number)[], errors: ValidationError[]): unknown {
  if (!Array.isArray(list)) return list;
  return list.map((item, index) => {
    if (!isResult(item)) return item;
    if (item.ok) return item.part;
    const inner = Array.isArray(item.errors) ? (item.errors as ValidationError[]) : [];
    if (inner.length === 0) {
      errors.push({ path: [...path, index], message: "A Part that failed to build was passed in." });
    }
    for (const error of inner) errors.push({ ...error, path: [...path, index, ...error.path] });
    return undefined;
  });
}

function normalizeOption(kind: string, name: string, value: unknown): Collected {
  const errors: ValidationError[] = [];
  switch (kind) {
    case "styledText":
      return { value: typeof value === "string" ? plain(value) : value, errors };
    case "tableRows":
      return {
        value: Array.isArray(value)
          ? value.map((row) =>
              Array.isArray(row) ? row.map((cell) => (typeof cell === "string" ? plain(cell) : cell)) : row,
            )
          : value,
        errors,
      };
    case "children":
    case "listItems":
      return { value: unwrap(value, [name], errors), errors };
    default:
      return { value, errors };
  }
}

function normalize(registry: PartRegistry, name: string, options: unknown): Collected {
  if (options !== undefined && !isRecord(options)) {
    return { value: options, errors: [] };
  }
  const definition = registry.get(name);
  const out: Json = {};
  const errors: ValidationError[] = [];
  for (const [key, raw] of Object.entries(options ?? {})) {
    if (raw === undefined) continue;
    const kind = definition?.options.find((option) => option.name === key)?.kind.kind;
    let result: Collected;
    if (key === "variants") result = { value: unwrap(raw, [key], errors), errors: [] };
    else result = normalizeOption(kind ?? "", key, raw);
    errors.push(...result.errors);
    out[key] = strip(result.value);
  }
  return { value: { name, ...out }, errors };
}

function stripPrefix(errors: readonly ValidationError[], prefix: readonly (string | number)[]) {
  return errors.map((error) => {
    const inside = prefix.every((key, i) => error.path[i] === key);
    return inside ? { ...error, path: error.path.slice(prefix.length) } : error;
  });
}

function buildPart(
  registry: PartRegistry,
  limits: Partial<Limits> | undefined,
  name: string,
  options: unknown,
): PartBuildResult {
  if (options !== undefined && !isRecord(options)) {
    return { ok: false, errors: [{ path: [], message: `Options for "${name}" must be an object.` }] };
  }
  const { value, errors } = normalize(registry, name, options);
  if (errors.length > 0) return { ok: false, errors };

  // A listItem is only valid inside a list, so it is checked there.
  const isItem = name === "listItem" && registry.get("list") !== undefined;
  const wrapped = isItem ? { name: "list", items: [value] } : value;
  const prefix = isItem ? ["parts", 0, "items", 0] : ["parts", 0];
  const result = validate({ version: CURRENT_VERSION, parts: [wrapped] }, registry, limits);
  if (!result.ok) return { ok: false, errors: stripPrefix(result.errors, prefix) };

  const first = result.document.parts[0] as Json;
  const part = isItem ? (first["items"] as unknown[])[0] : first;
  return { ok: true, part: part as BuiltPart<PartNames> };
}

/**
 * One function per Part in the registry, plus `document`. Everything is built
 * from the registry, so a new Part Definition gets a function with no edit here
 * (Requirement 11.1). The static type describes the standard registry.
 */
export function createBuilder(
  limits?: Partial<Limits>,
  registry: PartRegistry = standardRegistry,
): Builder {
  const builder: Record<string, unknown> = {};
  for (const name of registry.names) {
    builder[name] = (options?: unknown) => buildPart(registry, limits, name, options);
  }
  builder["document"] = (parts: readonly unknown[], options?: { version?: string }) => {
    const errors: ValidationError[] = [];
    const list = unwrap(parts, ["parts"], errors);
    if (errors.length > 0) return { ok: false, errors };
    const version = options?.version ?? CURRENT_VERSION;
    return validate({ version, parts: list }, registry, limits);
  };
  return builder as Builder;
}

/** A Builder for the standard registry under the default Limits. */
export const builder: Builder = createBuilder();
