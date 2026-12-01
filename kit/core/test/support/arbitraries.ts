import fc from "fast-check";
import type { OptionDefinition, OptionKind, PartDefinition } from "../../src/definition.js";
import { resolveLimits, type Limits } from "../../src/limits.js";
import { IMPLICIT_OPTION_NAMES, type PartRegistry } from "../../src/registry.js";
import { CURRENT_VERSION } from "../../src/version.js";

export type PartInstance = Record<string, unknown> & { name: string };
export interface GeneratedDocument {
  version: string;
  parts: PartInstance[];
}

// Generated documents stay small. Size limits below are the generator's own
// caps, and each is also clamped by the Limits in force.
const LIST_MAX = 3;
const VARIANTS_MAX = 2;
const TOP_LEVEL_MAX = 6;
const NESTING_CAP = 3;
const RUN_LENGTH = 12;
const RUNS_MAX = 3;
const CELLS_MAX = 4;
const ROWS_MAX = 3;
const COLUMNS_MAX = 4;
const IMAGE_BYTES_MAX = 32;
const FALLBACK_NUMBER_MAX = 1000;
const LIST_ITEM_NAME = "listItem";

function resolveOrThrow(limits?: Partial<Limits>): Limits {
  const resolved = resolveLimits(limits);
  if (!resolved.ok) throw new Error("The limits given to the generator are not valid.");
  return resolved.limits;
}

function isImplicit(definition: PartDefinition, option: OptionDefinition): boolean {
  return definition.allowsPriorityAndVariants && IMPLICIT_OPTION_NAMES.includes(option.name);
}

/** True when the Part cannot be built without child Parts, so it cannot sit at the nesting cap. */
function needsChildren(definition: PartDefinition): boolean {
  return (
    definition.requiresNonEmptyChildren === true ||
    definition.options.some(
      (o) => o.required && (o.kind.kind === "children" || o.kind.kind === "listItems"),
    )
  );
}

function styledTextArbitrary(limits: Limits): fc.Arbitrary<{ text: string; bold: boolean }[]> {
  const runs = Math.max(1, Math.min(RUNS_MAX, limits.maxTextLength));
  const length = Math.max(1, Math.min(RUN_LENGTH, Math.floor(limits.maxTextLength / runs)));
  // A run holds at least one visible character, so a generated textLine is never a blank line.
  const run = fc.record({
    text: fc.string({ minLength: 1, maxLength: length }).filter((s) => s.trim().length > 0),
    bold: fc.boolean(),
  });
  return fc.array(run, { minLength: 1, maxLength: runs });
}

function imageArbitrary(limits: Limits): fc.Arbitrary<Record<string, unknown>> {
  const maxBytes = Math.max(1, Math.min(IMAGE_BYTES_MAX, limits.maxImageBytes));
  return fc
    .record({
      bytes: fc.uint8Array({ minLength: 1, maxLength: maxBytes }),
      width: fc.integer({ min: 1, max: limits.maxImageDimension }),
      height: fc.integer({ min: 1, max: limits.maxImageDimension }),
    })
    .map(({ bytes, width, height }) => ({
      data: btoa(String.fromCharCode(...bytes)),
      width,
      height,
      byteSize: bytes.length,
    }));
}

function numberArbitrary(
  definition: PartDefinition,
  option: OptionDefinition,
  kind: Extract<OptionKind, { kind: "number" }>,
  limits: Limits,
): fc.Arbitrary<number> {
  let floor = kind.allowNegative ? kind.min : Math.max(kind.min ?? 0, 0);
  let ceiling = kind.maxFromLimit ? limits[kind.maxFromLimit] : kind.max;
  if (isImplicit(definition, option) && option.name === "priority") {
    floor = limits.priorityRange.min;
    ceiling = limits.priorityRange.max;
  }
  if (option.indentUnit) ceiling = Math.min(ceiling ?? limits.maxIndent, limits.maxIndent);
  const min = floor ?? 0;
  const max = ceiling ?? Math.max(min, FALLBACK_NUMBER_MAX);

  if (kind.integer) {
    return fc.integer({ min: kind.exclusiveMin ? min + 1 : min, max });
  }
  return fc
    .double({
      min,
      max,
      minExcluded: kind.exclusiveMin === true,
      noNaN: true,
      noDefaultInfinity: true,
    })
    // JSON turns -0 into 0, which would break a round trip.
    .map((value) => (value === 0 ? 0 : value));
}

function stringArbitrary(kind: Extract<OptionKind, { kind: "string" }>): fc.Arbitrary<string> {
  // Short strings stay far below every byte and length Limit.
  return fc.string({
    minLength: kind.nonEmpty ? 1 : 0,
    maxLength: Math.min(kind.maxLength ?? 20, 20),
  });
}

interface Context {
  registry: PartRegistry;
  limits: Limits;
  nestingCap: number;
}

function definitionsAt(ctx: Context, depth: number): PartDefinition[] {
  const atCap = depth >= ctx.nestingCap;
  return [...ctx.registry.definitions.values()].filter(
    (d) => d.name !== LIST_ITEM_NAME && !(atCap && needsChildren(d)),
  );
}

function childrenArbitrary(
  ctx: Context,
  depth: number,
  nonEmpty: boolean,
): fc.Arbitrary<PartInstance[]> {
  const candidates = definitionsAt(ctx, depth);
  if (candidates.length === 0) {
    if (nonEmpty) throw new Error("No Part can be generated at this depth.");
    return fc.constant([]);
  }
  return fc.array(
    fc.oneof(...candidates.map((d) => partAt(ctx, d, depth, true))),
    { minLength: nonEmpty ? 1 : 0, maxLength: LIST_MAX },
  );
}

function listItemsArbitrary(ctx: Context, depth: number): fc.Arbitrary<PartInstance[]> {
  const item = ctx.registry.get(LIST_ITEM_NAME);
  if (!item) throw new Error('The registry has no "listItem" Part for a listItems option.');
  return fc.array(partAt(ctx, item, depth, true), { minLength: 1, maxLength: LIST_MAX });
}

function optionArbitrary(
  ctx: Context,
  definition: PartDefinition,
  option: OptionDefinition,
  depth: number,
): fc.Arbitrary<unknown> {
  const kind = option.kind;
  switch (kind.kind) {
    case "string":
      return stringArbitrary(kind);
    case "number":
      return numberArbitrary(definition, option, kind, ctx.limits);
    case "boolean":
      return fc.boolean();
    case "enum":
      return fc.constantFrom(...kind.values);
    case "styledText":
      return styledTextArbitrary(ctx.limits);
    case "imageData":
      return imageArbitrary(ctx.limits);
    case "children":
      return childrenArbitrary(ctx, depth, kind.nonEmpty === true || definition.requiresNonEmptyChildren === true);
    case "listItems":
      return listItemsArbitrary(ctx, depth);
    case "tableColumns": {
      const columns = Math.max(1, Math.min(COLUMNS_MAX, ctx.limits.maxTableColumns));
      const { min, max } = ctx.limits.priorityRange;
      return fc.array(
        fc.record(
          {
            priority: fc.integer({ min, max }),
            minWidth: fc.integer({ min: 1, max: Math.min(10, ctx.limits.maxTextLength) }),
          },
          { requiredKeys: [] },
        ),
        { minLength: 1, maxLength: columns },
      );
    }
    case "tableRows": {
      const cell = styledTextArbitrary(ctx.limits);
      const row = fc.array(cell, { minLength: 1, maxLength: CELLS_MAX });
      return fc.array(row, { minLength: 1, maxLength: ROWS_MAX });
    }
    default: {
      const unreachable: never = kind;
      throw new Error(`Unhandled option kind: ${JSON.stringify(unreachable)}`);
    }
  }
}

function partAt(
  ctx: Context,
  definition: PartDefinition,
  depth: number,
  withVariants: boolean,
): fc.Arbitrary<PartInstance> {
  const canNest = depth < ctx.nestingCap;
  const shape: Record<string, fc.Arbitrary<unknown>> = {
    name: fc.constant(definition.name),
  };
  const requiredKeys: string[] = ["name"];

  for (const option of definition.options) {
    // The options of stub-additions are generated only at their default, which changes nothing, so the
    // properties of the earlier specs still describe their documents. Their other values have their own tests.
    if ((definition.name === "textLine" && option.name === "size") || (definition.name === "cut" && option.name === "style")) {
      shape[option.name] = fc.constant(option.default);
      continue;
    }
    if (isImplicit(definition, option) && option.name === "variants") {
      // A Variant is a Part of the same name. It replaces its parent, so it sits at the same depth.
      if (!withVariants) continue;
      shape[option.name] = fc.array(partAt(ctx, definition, depth, false), {
        minLength: 1,
        maxLength: VARIANTS_MAX,
      });
    } else {
      const nests = option.kind.kind === "children" || option.kind.kind === "listItems";
      if (nests && !canNest) {
        // Required nesting is excluded by `definitionsAt`, so only optional options reach here.
        if (option.required) throw new Error(`"${definition.name}" cannot be generated at depth ${depth}.`);
        continue;
      }
      shape[option.name] = optionArbitrary(ctx, definition, option, depth + (nests ? 1 : 0));
    }
    if (option.required) requiredKeys.push(option.name);
  }

  // Optional keys are either present or absent from the record, never `undefined`.
  return fc.record(shape, { requiredKeys }) as fc.Arbitrary<PartInstance>;
}

/**
 * A Part built from its definition. `depth` is the Part's own nesting depth,
 * starting at 1 for a top-level Part.
 */
export function partArbitrary(
  definition: PartDefinition,
  registry: PartRegistry,
  limits: Limits,
  depth: number,
): fc.Arbitrary<PartInstance> {
  const ctx: Context = {
    registry,
    limits,
    nestingCap: Math.min(limits.maxNestingDepth, NESTING_CAP),
  };
  return partAt(ctx, definition, depth, true);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function countParts(list: readonly unknown[]): number {
  let total = 0;
  for (const part of list) {
    if (!isObject(part)) continue;
    total += 1;
    for (const value of Object.values(part)) {
      if (Array.isArray(value)) total += countParts(value);
    }
  }
  return total;
}

function runsOfBlankParts(list: readonly unknown[], max: number): boolean {
  let run = 0;
  for (const part of list) {
    if (isObject(part) && part["name"] === "blankLine") {
      run += 1;
      if (run > max) return false;
    } else {
      run = 0;
    }
  }
  for (const part of list) {
    if (!isObject(part)) continue;
    for (const value of Object.values(part)) {
      if (Array.isArray(value) && !runsOfBlankParts(value, max)) return false;
    }
  }
  return true;
}

function tableCellsWithin(list: readonly unknown[], max: number): boolean {
  for (const part of list) {
    if (!isObject(part)) continue;
    if (part["name"] === "table") {
      let cells = 0;
      for (const key of ["rows", "headerRows", "footerRows"]) {
        const rows = part[key];
        if (Array.isArray(rows)) for (const row of rows) cells += (row as unknown[]).length;
      }
      if (cells > max) return false;
    }
    for (const value of Object.values(part)) {
      if (Array.isArray(value) && !tableCellsWithin(value, max)) return false;
    }
  }
  return true;
}

// The caps above already keep documents far below the default Limits. This
// check covers the case where a caller passes smaller ones.
function withinLimits(parts: readonly unknown[], limits: Limits): boolean {
  return (
    countParts(parts) <= limits.maxParts &&
    runsOfBlankParts(parts, limits.maxConsecutiveBlankLines) &&
    tableCellsWithin(parts, limits.maxTableCells)
  );
}

function topLevelCandidates(registry: PartRegistry): PartDefinition[] {
  return [...registry.definitions.values()].filter((d) => d.name !== LIST_ITEM_NAME);
}

/** Documents with a random selection and order of Parts. Valid by construction. */
export function receiptDocumentArbitrary(
  registry: PartRegistry,
  limits?: Partial<Limits>,
): fc.Arbitrary<GeneratedDocument> {
  const resolved = resolveOrThrow(limits);
  const candidates = topLevelCandidates(registry);
  if (candidates.length === 0) {
    return fc.constant({ version: CURRENT_VERSION, parts: [] });
  }
  return fc
    .array(
      fc.oneof(...candidates.map((d) => partArbitrary(d, registry, resolved, 1))),
      { maxLength: TOP_LEVEL_MAX },
    )
    .map((parts) => ({ version: CURRENT_VERSION, parts }))
    .filter((doc) => withinLimits(doc.parts, resolved));
}

/** Documents holding at least one Part of every registered name, in random order. */
export function allPartsDocumentArbitrary(
  registry: PartRegistry,
  limits?: Partial<Limits>,
): fc.Arbitrary<GeneratedDocument> {
  const resolved = resolveOrThrow(limits);
  const candidates = topLevelCandidates(registry);
  const everyPart = fc.tuple(...candidates.map((d) => partArbitrary(d, registry, resolved, 1)));
  const extras = fc.array(
    fc.oneof(...candidates.map((d) => partArbitrary(d, registry, resolved, 1))),
    { maxLength: 3 },
  );
  return fc
    .tuple(everyPart, extras)
    .chain(([required, more]) => {
      const all: PartInstance[] = [...required, ...more];
      const order = fc.shuffledSubarray(
        all.map((_, index) => index),
        { minLength: all.length, maxLength: all.length },
      );
      return order.map((indexes) => ({
        version: CURRENT_VERSION,
        parts: indexes.map((index) => all[index] as PartInstance),
      }));
    })
    .filter((doc) => withinLimits(doc.parts, resolved));
}
