import type { Limits } from "../limits.js";
import type { ValidationError } from "../result.js";
import type { PartRegistry } from "../registry.js";

type Path = readonly (string | number)[];

export interface StructureReport {
  errors: ValidationError[];
  /** True when an object contains itself. Schema parsing must not run on such input. */
  cyclic: boolean;
  /** Paths of child lists the walk refused to enter. Problems under them are not reported. */
  pruned: Path[];
  /** Parts counted, including nested Parts and Variants. */
  partCount: number;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** A `textLine` whose runs hold only whitespace counts as blank (Requirement 9.5). */
function isBlankLine(part: unknown): boolean {
  if (!isObject(part)) return false;
  if (part["name"] === "blankLine") return true;
  if (part["name"] !== "textLine") return false;
  const runs = part["text"];
  return (
    Array.isArray(runs) &&
    runs.every((run) => isObject(run) && typeof run["text"] === "string" && /^\s*$/u.test(run["text"]))
  );
}

/** The order cells are counted in for Requirement 16.13. */
const TABLE_ROW_OPTIONS = ["headerRows", "rows", "footerRows"] as const;

/**
 * Walks the Parts of a raw document and reports the Limits that need the whole
 * tree: Part count (Requirement 9.4), nesting depth (9.6), runs of blank lines
 * within one sibling list (9.5) and the cells of one table (16.13). It tracks the
 * objects on the current path, so a cycle is reported as too deep instead of
 * recursing forever. It never descends past `maxNestingDepth`, so its own
 * recursion is bounded by that Limit.
 *
 * Throws if reading the input throws. The caller turns that into a failure.
 */
export function walkStructure(
  input: unknown,
  registry: PartRegistry,
  limits: Limits,
): StructureReport {
  const report: StructureReport = { errors: [], cyclic: false, pruned: [], partCount: 0 };
  if (!isObject(input)) return report;

  const parts = input["parts"];
  if (!Array.isArray(parts)) return report;

  const onPath = new WeakSet<object>();
  let stopped = false;

  const walkList = (list: unknown, path: Path, depth: number, parentPath: Path): void => {
    if (!Array.isArray(list)) return;
    let blankRun = 0;
    for (let index = 0; index < list.length && !stopped; index += 1) {
      // One error per run, at the first line beyond the limit.
      blankRun = isBlankLine(list[index]) ? blankRun + 1 : 0;
      if (blankRun === limits.maxConsecutiveBlankLines + 1) {
        report.errors.push({
          path: [...path, index],
          message: `More than ${limits.maxConsecutiveBlankLines} blank lines in a row.`,
        });
      }
      walkPart(list[index], [...path, index], depth, parentPath);
    }
  };

  const checkTableCells = (table: Record<string, unknown>, path: Path): void => {
    let cells = 0;
    for (const option of TABLE_ROW_OPTIONS) {
      const rows = table[option];
      if (!Array.isArray(rows)) continue;
      for (let r = 0; r < rows.length; r += 1) {
        const row: unknown = rows[r];
        if (!Array.isArray(row)) continue;
        for (let c = 0; c < row.length; c += 1) {
          cells += 1;
          if (cells === limits.maxTableCells + 1) {
            report.errors.push({
              path: [...path, option, r, c],
              message: `A table can have at most ${limits.maxTableCells} cells across its header, body and footer rows.`,
            });
            return;
          }
        }
      }
    }
  };

  const walkPart = (part: unknown, path: Path, depth: number, parentPath: Path): void => {
    if (stopped || !isObject(part)) return;

    if (onPath.has(part)) {
      report.cyclic = true;
      report.errors.push({
        path: parentPath,
        message: `This document refers back to itself, so it is nested deeper than the maximum of ${limits.maxNestingDepth}.`,
      });
      return;
    }

    report.partCount += 1;
    if (report.partCount > limits.maxParts) {
      report.errors.push({
        path,
        message: `The document has more than the maximum of ${limits.maxParts} Parts, counting nested Parts and Variants.`,
      });
      stopped = true;
      return;
    }

    const name = part["name"];
    const definition = typeof name === "string" ? registry.get(name) : undefined;
    if (!definition) return;

    if (name === "table") checkTableCells(part, path);

    onPath.add(part);
    try {
      for (const option of definition.options) {
        if (option.kind.kind !== "children" && option.kind.kind !== "listItems") continue;
        const value = part[option.name];
        if (!Array.isArray(value)) continue;

        const optionPath = [...path, option.name];
        if (option.name === "variants") {
          // A Variant replaces its parent, so it sits at the same depth.
          walkList(value, optionPath, depth, path);
        } else if (depth >= limits.maxNestingDepth) {
          if (value.length > 0) {
            report.errors.push({
              path,
              message: `Parts are nested deeper than the maximum of ${limits.maxNestingDepth}.`,
            });
            report.pruned.push(optionPath);
          }
        } else {
          walkList(value, optionPath, depth + 1, path);
        }
      }
    } finally {
      onPath.delete(part);
    }
  };

  walkList(parts, ["parts"], 1, []);
  return report;
}
