import {
  componentParts,
  contextFor,
  everydaySkin,
  expand,
  halloweenSkin,
  layout,
  standardRegistry,
  type AcceptedSkin,
  type PartRegistry,
} from "@tickertape/core";

// The kit names the receipt code takes as arguments, so a test can pass a fake that wraps them.

export interface Kit {
  expand: typeof expand;
  layout: typeof layout;
  contextFor: typeof contextFor;
  componentParts: typeof componentParts;
  everydaySkin: AcceptedSkin;
  halloweenSkin: AcceptedSkin;
  standardRegistry: PartRegistry;
}

export const realKit: Kit = { expand, layout, contextFor, componentParts, everydaySkin, halloweenSkin, standardRegistry };
