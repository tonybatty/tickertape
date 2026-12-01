import { z } from "zod";
import type { OptionDefinition, OptionKind } from "../definition.js";
import type { Limits } from "../limits.js";

export interface OptionContext {
  limits: Limits;
  /** The general Part union (every Part except `listItem`). Lazy, because Parts nest. */
  part: z.ZodType;
  /** The schema for a `listItem` Part, or `undefined` when the registry has none. */
  listItem: z.ZodType | undefined;
}

/** Counts Unicode code points without building an array. */
export function codePointLength(text: string): number {
  let count = 0;
  for (const _ of text) count += 1;
  return count;
}

function styledText(limits: Limits): z.ZodType {
  const run = z.strictObject({
    text: z.string().min(1, "A Styled_Run needs non-empty text."),
    bold: z.boolean(),
  });
  return z
    .array(run)
    .min(1, "Styled_Text needs at least one Styled_Run.")
    .check((ctx) => {
      let total = 0;
      for (const item of ctx.value) total += codePointLength(item.text);
      if (total > limits.maxTextLength) {
        ctx.issues.push({
          code: "custom",
          input: ctx.value,
          message: `Styled_Text has ${total} characters. The maximum is ${limits.maxTextLength}.`,
        });
      }
    });
}

function numberSchema(kind: Extract<OptionKind, { kind: "number" }>): z.ZodNumber {
  let schema = kind.integer ? z.number().int() : z.number();
  // Negative values need an explicit opt-in. Without one the floor is 0.
  const floor = kind.allowNegative ? kind.min : Math.max(kind.min ?? 0, 0);
  if (floor !== undefined) schema = schema.min(floor);
  if (kind.max !== undefined) schema = schema.max(kind.max);
  return schema;
}

function imageData(): z.ZodType {
  // Shape only. Decoding, size and dimension checks belong to the image Part.
  return z.strictObject({
    data: z.string(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    byteSize: z.number().int().nonnegative(),
  });
}

function tableColumns(limits: Limits): z.ZodType {
  const column = z.strictObject({
    priority: z
      .number()
      .int()
      .min(limits.priorityRange.min)
      .max(limits.priorityRange.max)
      .optional(),
    minWidth: z.number().int().positive().max(limits.maxTextLength).optional(),
  });
  return z
    .array(column)
    .min(1, "A table needs at least one column.")
    .check((ctx) => {
      if (ctx.value.length > limits.maxTableColumns) {
        // Report at the first column beyond the limit.
        ctx.issues.push({
          code: "custom",
          input: ctx.value,
          path: [limits.maxTableColumns],
          message: `A table can have at most ${limits.maxTableColumns} columns.`,
        });
      }
    });
}

function tableRows(limits: Limits): z.ZodType {
  const row = z.array(styledText(limits)).min(1, "A table row needs at least one cell.");
  return z.array(row).min(1, "A list of table rows needs at least one row.");
}

/** The schema for an option's value, before optionality and metadata. */
export function valueSchema(kind: OptionKind, ctx: OptionContext): z.ZodType {
  switch (kind.kind) {
    case "string": {
      let schema = z.string();
      if (kind.nonEmpty) schema = schema.min(1);
      if (kind.maxLength !== undefined) schema = schema.max(kind.maxLength);
      return schema;
    }
    case "number":
      return numberSchema(kind);
    case "boolean":
      return z.boolean();
    case "enum":
      return z.enum(kind.values as [string, ...string[]]);
    case "styledText":
      return styledText(ctx.limits);
    case "imageData":
      return imageData();
    case "children": {
      const children = z.array(ctx.part);
      return kind.nonEmpty ? children.min(1) : children;
    }
    case "listItems": {
      const item = ctx.listItem ?? z.never();
      return z.array(item).min(1, "A list needs at least one listItem.");
    }
    case "tableColumns":
      return tableColumns(ctx.limits);
    case "tableRows":
      return tableRows(ctx.limits);
    default: {
      const unreachable: never = kind;
      throw new Error(`Unhandled option kind: ${JSON.stringify(unreachable)}`);
    }
  }
}

/**
 * Adds the description and default as metadata, then optionality. The default
 * is metadata only: it is never applied to a parsed value (Requirement 4.5).
 * Optional means the key may be absent. `null` and `undefined` stay invalid.
 */
export function finishOption(
  schema: z.ZodType,
  option: Pick<OptionDefinition, "required" | "default" | "description">,
): z.ZodType {
  let described: z.ZodType = schema.describe(option.description);
  if (option.default !== undefined) described = described.meta({ default: option.default });
  return option.required ? described : z.exactOptional(described);
}

export function optionSchema(option: OptionDefinition, ctx: OptionContext): z.ZodType {
  let value = valueSchema(option.kind, ctx);
  if (option.indentUnit && option.kind.kind === "number") {
    value = (value as z.ZodNumber).max(ctx.limits.maxIndent);
  }
  return finishOption(value, option);
}
