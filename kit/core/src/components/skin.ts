import { bodyFont, smallFont } from "../raster/fonts/faces.js";
import { cells } from "./text.js";
import type { AcceptedSkin, ComponentDefinition, Role, Skin, SkinError } from "./types.js";

const ROLES: readonly Role[] = ["title", "heading", "body"];

/**
 * Checks a skin against every Skin_Field of the definitions and returns every error.
 * A skin never changes a column count, so a mark of the wrong length is refused.
 */
export function defineSkin(
  skin: Skin,
  definitions: readonly ComponentDefinition[],
): { ok: true; skin: AcceptedSkin } | { ok: false; errors: readonly SkinError[] } {
  const errors: SkinError[] = [];
  const add = (piece: string, field: string, message: string) => errors.push({ skin: skin.id, piece, field, message });

  for (const role of ROLES) {
    const style = skin.roles?.[role];
    if (style === undefined || typeof style.bold !== "boolean" || typeof style.upper !== "boolean") {
      add("roles", role, `Skin "${skin.id}" has no style for the role "${role}". Give it bold and upper as true or false.`);
    }
  }

  for (const definition of definitions) {
    for (const { field, cells: wanted } of definition.skinFields) {
      const value = skin.marks?.[definition.name]?.[field];
      if (typeof value !== "string") {
        add(
          definition.name,
          field,
          `Skin "${skin.id}" has no mark for "${definition.name}" field "${field}". Add a mark of ${wanted} cells.`,
        );
        continue;
      }
      const have = cells(value);
      if (have !== wanted) {
        add(
          definition.name,
          field,
          `Skin "${skin.id}" cannot be added: the "${definition.name}" mark "${field}" is ${have} cells, but it must be ${wanted}. A skin never changes a column count. Shorten or pad the mark to ${wanted} cells.`,
        );
      }
      for (const character of new Set(Array.from(value))) {
        if (!bodyFont.characters.has(character) || !smallFont.characters.has(character)) {
          add(
            definition.name,
            field,
            `Skin "${skin.id}" cannot be added: the "${definition.name}" mark "${field}" holds the character "${character}", which the printer fonts cannot print. Use a character from printable ASCII.`,
          );
        }
      }
    }
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, skin: skin as AcceptedSkin };
}
