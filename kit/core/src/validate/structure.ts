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

/**
 * Walks the Parts of a raw document and reports the Limits that need the whole
 * tree: Part count (Requirement 9.4) and nesting depth (9.6). It tracks the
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
    for (let index = 0; index < list.length && !stopped; index += 1) {
      walkPart(list[index], [...path, index], depth, parentPath);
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
