import { contextFor } from "../../src/components/context.js";
import { toCustomPart } from "../../src/components/define.js";
import { defineSkin } from "../../src/components/skin.js";
import { everydaySkinData, halloweenSkinData } from "../../src/components/skins.js";
import type { AcceptedSkin, ComponentContext, ComponentDefinition, Skin } from "../../src/components/types.js";
import { expand } from "../../src/expand.js";
import { layout } from "../../src/layout/layout.js";
import type { Page, PlacedItem } from "../../src/layout/types.js";
import { standardRegistry } from "../../src/parts/index.js";
import { render } from "../../src/raster/render.js";
import type { Bitmap } from "../../src/raster/bitmap.js";
import type { ReceiptDocument } from "../../src/types.js";
import { CURRENT_VERSION } from "../../src/version.js";
import { profileFor, readingText, type TestWidth } from "./describeComponent.js";

export { everydaySkinData, halloweenSkinData };

export function accepted(definition: ComponentDefinition, data: Skin = everydaySkinData): AcceptedSkin {
  const result = defineSkin(data, [definition]);
  if (!result.ok) throw new Error(result.errors.map((error) => error.message).join(" "));
  return result.skin;
}

export function contextAt(width: TestWidth): ComponentContext {
  const result = contextFor(profileFor(width));
  if (!result.ok) throw new Error(result.message);
  return result.context;
}

/** Expands, lays out and returns the Page of one piece. Throws with the message if a step fails. */
export function pageOf(
  definition: ComponentDefinition,
  options: Record<string, unknown>,
  width: TestWidth = 384,
  data: Skin = everydaySkinData,
  extra: unknown[] = [],
): Page {
  const expanded = expand(
    { version: CURRENT_VERSION, parts: [{ name: definition.name, ...options }, ...extra] },
    [toCustomPart(definition, accepted(definition, data))],
    standardRegistry,
    undefined,
    contextAt(width),
  );
  if (!expanded.ok) throw new Error(expanded.errors.map((error) => error.message).join(" | "));
  const laid = layout(expanded.document as unknown as ReceiptDocument, profileFor(width));
  if (!laid.ok) throw new Error(laid.message);
  return laid.page;
}

export function bitmapOf(page: Page, width: TestWidth): Bitmap {
  const drawn = render(page, profileFor(width));
  if (!drawn.ok) throw new Error(drawn.error.message);
  return drawn.bitmap;
}

/** One string per Row. Text Rows are exactly `columns` wide. */
export const rowsOf = (page: Page): string[] => page.plainText.split("\n");

export const textItems = (page: Page): PlacedItem[] => page.placedItems.filter((item) => item.kind === "text");

/** The text of a Page in reading order with spaces removed and A to Z in lower case. */
export const readingTextOf = (page: Page): string => readingText(page);

/** The height of the page in dots, from the Row count of the plain text. */
export const heightOf = (page: Page): number => page.totalLengthMm;
