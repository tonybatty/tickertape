import { DEFAULT_LIMITS } from "../limits.js";
import { cells } from "./text.js";
import type { ComponentDefinition, ComponentOption } from "./types.js";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const list = (names: readonly string[]): string => (names.length === 0 ? "none" : names.join(", "));

function kindName(option: ComponentOption): string {
  switch (option.kind) {
    case "text":
      return "text";
    case "integer":
      return "a whole number";
    case "boolean":
      return "true or false";
    case "choice":
      return `one of ${option.values.join(", ")}`;
    case "rows":
      return "a list of rows";
  }
}

function checkValue(piece: string, option: ComponentOption, value: unknown, where: string): void {
  const label = `The "${piece}" option "${option.name}"${where}`;
  const wrong = (): never => {
    throw new Error(`${label} must be ${kindName(option)}. Change it to ${kindName(option)}.`);
  };
  switch (option.kind) {
    case "text": {
      if (typeof value !== "string") return wrong();
      const length = cells(value);
      if (length < option.min || length > option.max) {
        throw new Error(
          `${label} must be ${option.min} to ${option.max} characters, but it has ${length}. ${length > option.max ? "Shorten" : "Lengthen"} it.`,
        );
      }
      return;
    }
    case "integer": {
      if (typeof value !== "number" || !Number.isInteger(value)) return wrong();
      if (value < option.min || value > option.max) {
        throw new Error(`${label} must be ${option.min} to ${option.max}, but it is ${value}. Use a number in that range.`);
      }
      return;
    }
    case "boolean":
      if (typeof value !== "boolean") return wrong();
      return;
    case "choice":
      if (typeof value !== "string" || !option.values.includes(value)) return wrong();
      return;
    case "rows": {
      if (!Array.isArray(value)) return wrong();
      if (value.length < option.min || value.length > option.max) {
        throw new Error(
          `${label} must have ${option.min} to ${option.max} rows, but it has ${value.length}. ${value.length > option.max ? "Remove some rows" : "Add rows"}.`,
        );
      }
      value.forEach((row, index) => {
        if (!isRecord(row)) {
          throw new Error(`${label} row ${index + 1} must be an object with the fields ${list(option.fields.map((f) => f.name))}.`);
        }
        checkFields(piece, option.fields, row, ` in "${option.name}" (row ${index + 1})`);
      });
      return;
    }
  }
}

function checkFields(
  piece: string,
  fields: readonly ComponentOption[],
  values: Record<string, unknown>,
  where: string,
): void {
  const known = fields.map((field) => field.name);
  for (const name of Object.keys(values)) {
    if (!known.includes(name)) {
      throw new Error(`The "${piece}" piece has no option "${name}"${where}. Its options are ${list(known)}.`);
    }
  }
  for (const field of fields) {
    const value = values[field.name];
    if (value === undefined) {
      if (field.required) throw new Error(`The "${piece}" option "${field.name}"${where} is required. Add it.`);
      continue;
    }
    checkValue(piece, field, value, where);
  }
}

/**
 * Throws an `Error` that names the piece and the option when `options` does not fit the
 * definition. `priority` is the one option every piece accepts: a whole number 0 to 100.
 */
export function checkOptions(definition: Pick<ComponentDefinition, "name" | "options">, options: unknown): void {
  if (!isRecord(options)) {
    throw new Error(`The "${definition.name}" piece needs its options as an object. Pass an object.`);
  }
  const { min, max } = DEFAULT_LIMITS.priorityRange;
  const { priority, ...rest } = options;
  if (priority !== undefined) {
    if (typeof priority !== "number" || !Number.isInteger(priority) || priority < min || priority > max) {
      throw new Error(`The "${definition.name}" option "priority" must be a whole number from ${min} to ${max}. Change it.`);
    }
  }
  checkFields(definition.name, definition.options, rest, "");
}
