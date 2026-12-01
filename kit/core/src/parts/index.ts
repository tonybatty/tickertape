import type { PartDefinition } from "../definition.js";
import { buildRegistry } from "../registry.js";
import { barDefinition } from "./bar.js";
import { blankLineDefinition } from "./blankLine.js";
import { cutDefinition } from "./cut.js";
import { groupDefinition } from "./group.js";
import { imageDefinition } from "./image.js";
import { listDefinition } from "./list.js";
import { listItemDefinition } from "./listItem.js";
import { qrCodeDefinition } from "./qrCode.js";
import { tableDefinition } from "./table.js";
import { textLineDefinition } from "./textLine.js";

/** The ten standard Part Definitions (Requirement 14.1). */
export const standardPartDefinitions = [
  textLineDefinition,
  blankLineDefinition,
  barDefinition,
  imageDefinition,
  groupDefinition,
  listDefinition,
  listItemDefinition,
  tableDefinition,
  qrCodeDefinition,
  cutDefinition,
] as const satisfies readonly PartDefinition[];

export const standardRegistry = buildRegistry(standardPartDefinitions);
