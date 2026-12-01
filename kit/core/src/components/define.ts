import type { CustomPartDefinition } from "../expand.js";
import type { GroupPart } from "../types.js";
import { checkOptions } from "./options.js";
import type { AcceptedSkin, ComponentContext, ComponentDefinition } from "./types.js";

const isFiniteNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

export function isComponentContext(value: unknown): value is ComponentContext {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (["contentWidth", "cellWidth", "lineHeight", "dotsPerMm", "columns"] as const).every((key) =>
    isFiniteNumber(record[key]),
  );
}

/**
 * Turns a piece into a Custom_Part for `expand`. Every failure is a thrown `Error`,
 * which `expand` reports at the part's path.
 */
export function toCustomPart(definition: ComponentDefinition, skin: AcceptedSkin): CustomPartDefinition {
  return {
    name: definition.name,
    expand(options, context) {
      if (!isComponentContext(context)) {
        throw new Error(
          `The "${definition.name}" piece needs the paper width. Pass contextFor(profile).context as the fifth argument of expand.`,
        );
      }
      checkOptions(definition, options);
      // `build` gets the options as given, so a build that changes them fails the generated suite.
      const group: GroupPart = definition.build(options, skin, context);
      const { priority } = options;
      return priority === undefined ? group : { ...group, priority: priority as number };
    },
  };
}
