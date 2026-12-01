import type { OptionDefinition, PartDefinition } from "./definition.js";

export interface PartRegistry {
  readonly definitions: ReadonlyMap<string, PartDefinition>;
  get(name: string): PartDefinition | undefined;
  readonly names: readonly string[];
}

// The only place the implicit options are defined. The `priority` range comes
// from Limits and `variants` takes the parent's Part name, so the schema
// builder (not this file) applies both when it reads these two names.
const PRIORITY_OPTION: OptionDefinition = {
  name: "priority",
  kind: { kind: "number", integer: true },
  required: false,
  description: "Importance of this Part when content has to be dropped. Higher is kept longer.",
};

const VARIANTS_OPTION: OptionDefinition = {
  name: "variants",
  kind: { kind: "children" },
  required: false,
  description: "Alternative versions of this Part, each with the same Part name.",
};

export const IMPLICIT_OPTION_NAMES: readonly string[] = [
  PRIORITY_OPTION.name,
  VARIANTS_OPTION.name,
];

/** Throws on a duplicate Part name or a clashing option name. These are programmer errors. */
export function buildRegistry(definitions: readonly PartDefinition[]): PartRegistry {
  const map = new Map<string, PartDefinition>();

  for (const definition of definitions) {
    if (map.has(definition.name)) {
      throw new Error(`Duplicate Part definition: "${definition.name}".`);
    }

    const seen = new Set<string>();
    for (const option of definition.options) {
      if (seen.has(option.name)) {
        throw new Error(`Part "${definition.name}" declares option "${option.name}" twice.`);
      }
      seen.add(option.name);
      if (definition.allowsPriorityAndVariants && IMPLICIT_OPTION_NAMES.includes(option.name)) {
        throw new Error(
          `Part "${definition.name}" declares "${option.name}", which the registry adds itself.`,
        );
      }
    }

    const merged: PartDefinition = definition.allowsPriorityAndVariants
      ? { ...definition, options: [...definition.options, PRIORITY_OPTION, VARIANTS_OPTION] }
      : { ...definition, options: [...definition.options] };
    map.set(definition.name, merged);
  }

  return {
    definitions: map,
    get: (name) => map.get(name),
    names: [...map.keys()],
  };
}
