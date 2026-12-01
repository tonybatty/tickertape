import { z } from "zod";
import type { PartDefinition } from "../definition.js";
import type { Limits } from "../limits.js";
import { IMPLICIT_OPTION_NAMES, type PartRegistry } from "../registry.js";
import { SUPPORTED_VERSIONS } from "../version.js";
import { finishOption, optionSchema, type OptionContext } from "./options.js";

/** The only Part that may appear in a list's `items`, and nowhere else. */
export const LIST_ITEM_PART_NAME = "listItem";

export interface Schemas {
  /** The whole Receipt_Document. */
  root: z.ZodType;
  /** Any Part except `listItem`. Used for top-level `parts` and `children`. */
  part: z.ZodType;
  /** The `listItem` Part, or `undefined` when the registry has none. */
  listItem: z.ZodType | undefined;
  /** One schema per registered Part name. */
  byName: ReadonlyMap<string, z.ZodType>;
}

const cache = new WeakMap<PartRegistry, Map<string, Schemas>>();

function buildPart(
  definition: PartDefinition,
  ctx: OptionContext,
  self: () => z.ZodType,
): z.ZodType {
  const limits = ctx.limits;
  const shape: Record<string, z.ZodType> = { name: z.literal(definition.name) };

  for (const option of definition.options) {
    const implicit =
      definition.allowsPriorityAndVariants && IMPLICIT_OPTION_NAMES.includes(option.name);
    if (implicit && option.name === "priority") {
      const priority = z
        .number()
        .int()
        .min(limits.priorityRange.min)
        .max(limits.priorityRange.max);
      shape[option.name] = finishOption(priority, option);
    } else if (implicit && option.name === "variants") {
      // A Variant is a Part of the same name, validated under the same rules.
      shape[option.name] = finishOption(z.array(z.lazy(self)), option);
    } else if (definition.requiresNonEmptyChildren && option.kind.kind === "children") {
      // The empty-list error goes on the container, not on `children` (Requirement 10.2).
      shape[option.name] = optionSchema({ ...option, kind: { kind: "children" } }, ctx);
    } else {
      shape[option.name] = optionSchema(option, ctx);
    }
  }

  const childrenOption = definition.options.find(
    (o) => o.kind.kind === "children" && o.name === "children",
  );
  let schema: z.ZodType = z.strictObject(shape).describe(definition.description);
  if (definition.requiresNonEmptyChildren && childrenOption) {
    schema = (schema as z.ZodObject).check((check) => {
      const children = (check.value as Record<string, unknown>)[childrenOption.name];
      if (Array.isArray(children) && children.length === 0) {
        check.issues.push({
          code: "custom",
          input: check.value,
          message: `A "${definition.name}" needs at least one child Part.`,
        });
      }
    });
  }
  return schema;
}

/** Builds every schema for a registry and Limits. Cached per registry and Limits. */
export function buildSchemas(registry: PartRegistry, limits: Limits): Schemas {
  let perRegistry = cache.get(registry);
  if (!perRegistry) {
    perRegistry = new Map();
    cache.set(registry, perRegistry);
  }
  const key = JSON.stringify(limits);
  const cached = perRegistry.get(key);
  if (cached) return cached;

  const byName = new Map<string, z.ZodType>();
  let generalPart: z.ZodType = z.never();
  const ctx: OptionContext = {
    limits,
    part: z.lazy(() => generalPart),
    listItem: z.lazy(() => byName.get(LIST_ITEM_PART_NAME) ?? z.never()),
  };

  for (const definition of registry.definitions.values()) {
    byName.set(
      definition.name,
      buildPart(definition, ctx, () => byName.get(definition.name)!),
    );
  }
  const listItem = byName.get(LIST_ITEM_PART_NAME);

  const general = [...byName.entries()]
    .filter(([name]) => name !== LIST_ITEM_PART_NAME)
    .map(([, schema]) => schema);
  if (general.length > 0) {
    generalPart = z.discriminatedUnion(
      "name",
      general as unknown as [z.ZodObject, ...z.ZodObject[]],
    );
  }

  const root = z.strictObject({
    version: z.enum(SUPPORTED_VERSIONS),
    parts: z.array(z.lazy(() => generalPart)),
  });

  const schemas: Schemas = { root, part: generalPart, listItem, byName };
  perRegistry.set(key, schemas);
  return schemas;
}
