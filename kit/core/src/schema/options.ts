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

const encoder = new TextEncoder();

/** The UTF-8 byte length of a string. */
export function utf8ByteLength(text: string): number {
  return encoder.encode(text).length;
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

function numberSchema(
  kind: Extract<OptionKind, { kind: "number" }>,
  limits: Limits,
): z.ZodNumber {
  let schema = kind.integer ? z.number().int() : z.number();
  // Negative values need an explicit opt-in. Without one the floor is 0.
  const floor = kind.allowNegative ? kind.min : Math.max(kind.min ?? 0, 0);
  if (floor !== undefined) schema = kind.exclusiveMin ? schema.gt(floor) : schema.min(floor);
  const ceiling = kind.maxFromLimit ? limits[kind.maxFromLimit] : kind.max;
  if (ceiling !== undefined) schema = schema.max(ceiling);
  return schema;
}

const BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
const BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/**
 * Strict, canonical base64 (RFC 4648, with padding). Returns the decoded byte
 * length, or `undefined` when the text is not valid. `Buffer.from` is not used
 * because it silently skips characters it does not understand.
 */
export function strictBase64Length(text: string): number | undefined {
  if (text.length === 0 || !BASE64.test(text)) return undefined;
  const padding = text.endsWith("==") ? 2 : text.endsWith("=") ? 1 : 0;
  if (padding > 0) {
    // Unused trailing bits must be zero, or two strings would decode the same.
    const last = BASE64_ALPHABET.indexOf(text[text.length - padding - 1] as string);
    if (last % (padding === 2 ? 16 : 4) !== 0) return undefined;
  }
  return (text.length / 4) * 3 - padding;
}

function imageData(limits: Limits): z.ZodType {
  // Problems found by the checks below are reported on the image Part, not on
  // this option (Requirements 6.2 to 6.5). `mapIssue` in validate/index.ts does that.
  return z
    .strictObject({
      data: z.string(),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
      byteSize: z.number().int().nonnegative(),
    })
    .check((ctx) => {
      const image = ctx.value;
      const problem = (message: string) =>
        ctx.issues.push({ code: "custom", input: image, message });
      const decoded = strictBase64Length(image.data);
      if (decoded === undefined) {
        problem("The image data is not valid base64.");
      } else if (decoded !== image.byteSize) {
        problem(
          `The image data decodes to ${decoded} bytes, but byteSize says ${image.byteSize}.`,
        );
      }
      if (image.width > limits.maxImageDimension || image.height > limits.maxImageDimension) {
        problem(`Image width and height can be at most ${limits.maxImageDimension} dots.`);
      }
      if (image.byteSize > limits.maxImageBytes) {
        problem(`The image can be at most ${limits.maxImageBytes} bytes.`);
      }
    });
}

function tableColumns(
  kind: Extract<OptionKind, { kind: "tableColumns" }>,
  limits: Limits,
): z.ZodType {
  const defaults = kind.columnDefaults;
  const column = z.strictObject({
    priority: z
      .number()
      .int()
      .min(limits.priorityRange.min)
      .max(limits.priorityRange.max)
      .meta(defaults ? { default: defaults.priority } : {})
      .optional(),
    minWidth: z
      .number()
      .int()
      .positive()
      .max(limits.maxTextLength)
      .meta(defaults ? { default: defaults.minWidth } : {})
      .optional(),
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
      const byteLimitName = kind.maxBytesFromLimit;
      if (byteLimitName === undefined) return schema;
      const maxBytes = ctx.limits[byteLimitName];
      // Limited by UTF-8 bytes, not code points: a QR code stores bytes.
      return schema.refine((text) => utf8ByteLength(text) <= maxBytes, {
        message: `The text can be at most ${maxBytes} UTF-8 bytes.`,
      });
    }
    case "number":
      return numberSchema(kind, ctx.limits);
    case "boolean":
      return z.boolean();
    case "enum":
      return z.enum(kind.values as [string, ...string[]]);
    case "styledText":
      return styledText(ctx.limits);
    case "imageData":
      return imageData(ctx.limits);
    case "children": {
      const children = z.array(ctx.part);
      return kind.nonEmpty ? children.min(1) : children;
    }
    case "listItems": {
      const item = ctx.listItem ?? z.never();
      return z.array(item).min(1, "A list needs at least one listItem.");
    }
    case "tableColumns":
      return tableColumns(kind, ctx.limits);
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
