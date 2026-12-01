import type { CustomPartDefinition } from "../expand.js";
import { badge } from "./badge.js";
import { barChart } from "./barChart.js";
import { callout } from "./callout.js";
import { toCustomPart } from "./define.js";
import { dropCap } from "./dropCap.js";
import { field } from "./field.js";
import { masthead } from "./masthead.js";
import { ornament } from "./ornament.js";
import { sectionBar } from "./sectionBar.js";
import { defineSkin } from "./skin.js";
import { everydaySkinData, halloweenSkinData } from "./skins.js";
import { stub } from "./stub.js";
import { tickList } from "./tickList.js";
import type { AcceptedSkin, ComponentDefinition, Skin } from "./types.js";

/**
 * The pieces, in priority order. The order is also the cut order: the last piece goes first.
 * The first seven are the Safe_Minimum: the apps use these seven, and `.kiro/steering/roadmap.md`
 * cuts components from ten to seven, last first. To cut a piece, delete its file, its test and its
 * line here. The generated suite, the skin checks and the gallery all read this list.
 */
export const COMPONENTS: readonly ComponentDefinition[] = [
  masthead,
  sectionBar,
  field,
  stub,
  tickList,
  dropCap,
  ornament, // end of the safe minimum
  badge,
  callout,
  barChart,
];

/** The pieces as Custom_Parts for `expand`, in one accepted skin. */
export function componentParts(skin: AcceptedSkin): readonly CustomPartDefinition[] {
  return COMPONENTS.map((definition) => toCustomPart(definition, skin));
}

function accept(data: Skin): AcceptedSkin {
  const result = defineSkin(data, COMPONENTS);
  // A refusal here is a programmer error in `skins.ts`, so it throws with every message.
  if (!result.ok) throw new Error(result.errors.map((error) => error.message).join(" "));
  return result.skin;
}

export const everydaySkin: AcceptedSkin = accept(everydaySkinData);
export const halloweenSkin: AcceptedSkin = accept(halloweenSkinData);
