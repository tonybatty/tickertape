import type { ValidationError } from "./result.js";

export interface Limits {
  maxParts: number;
  maxConsecutiveBlankLines: number;
  maxNestingDepth: number;
  /** Unicode code points per Styled_Text. */
  maxTextLength: number;
  /** Dots, width and height. */
  maxImageDimension: number;
  maxImageBytes: number;
  maxImageWidthMm: number;
  /** Character_Cells. */
  maxIndent: number;
  /** UTF-8 bytes. */
  maxQrDataLength: number;
  maxTableColumns: number;
  /** Cells across header, body and footer rows. */
  maxTableCells: number;
  maxExpansionDepth: number;
  priorityRange: { min: number; max: number };
}

export const DEFAULT_LIMITS: Limits = {
  maxParts: 2000,
  maxConsecutiveBlankLines: 20,
  maxNestingDepth: 32,
  maxTextLength: 2000,
  maxImageDimension: 4096,
  maxImageBytes: 5_000_000,
  maxImageWidthMm: 200,
  maxIndent: 64,
  maxQrDataLength: 2953,
  maxTableColumns: 16,
  maxTableCells: 4000,
  maxExpansionDepth: 10,
  priorityRange: { min: 0, max: 100 },
};

export type LimitsResult =
  | { ok: true; limits: Limits }
  | { ok: false; errors: readonly ValidationError[] };

type NumericField = Exclude<keyof Limits, "priorityRange">;

const NUMERIC_FIELDS: readonly NumericField[] = [
  "maxParts",
  "maxConsecutiveBlankLines",
  "maxNestingDepth",
  "maxTextLength",
  "maxImageDimension",
  "maxImageBytes",
  "maxImageWidthMm",
  "maxIndent",
  "maxQrDataLength",
  "maxTableColumns",
  "maxTableCells",
  "maxExpansionDepth",
];

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function defaults(): Limits {
  return { ...DEFAULT_LIMITS, priorityRange: { ...DEFAULT_LIMITS.priorityRange } };
}

/**
 * Merges a partial Limits object over DEFAULT_LIMITS. A field that is absent
 * or `undefined` keeps its default. Never throws.
 */
export function resolveLimits(partial?: Partial<Limits>): LimitsResult {
  if (partial === undefined) return { ok: true, limits: defaults() };

  const errors: ValidationError[] = [];
  const limits = defaults();

  try {
    const supplied = partial as Record<string, unknown>;
    for (const field of NUMERIC_FIELDS) {
      const value = supplied[field];
      if (value === undefined) continue;
      if (isPositiveInteger(value)) {
        limits[field] = value;
      } else {
        errors.push({
          path: ["limits", field],
          message: `Limit "${field}" must be a positive whole number.`,
        });
      }
    }

    const range = supplied["priorityRange"];
    if (range !== undefined) {
      const r = range as { min?: unknown; max?: unknown } | null;
      const min = typeof r === "object" && r !== null ? r.min : undefined;
      const max = typeof r === "object" && r !== null ? r.max : undefined;
      if (isNonNegativeInteger(min) && isNonNegativeInteger(max) && min <= max) {
        limits.priorityRange = { min, max };
      } else {
        errors.push({
          path: ["limits", "priorityRange"],
          message:
            'Limit "priorityRange" must be an object with whole numbers "min" and "max", where 0 <= min <= max.',
        });
      }
    }
  } catch {
    return {
      ok: false,
      errors: [{ path: ["limits"], message: "The limits could not be read." }],
    };
  }

  return errors.length > 0 ? { ok: false, errors } : { ok: true, limits };
}
