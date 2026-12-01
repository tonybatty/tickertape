export type OptionKind =
  | {
      kind: "string";
      maxLength?: number;
      nonEmpty?: boolean;
      /** The UTF-8 byte length is limited by this field of the Limits in force, so it follows custom Limits. */
      maxBytesFromLimit?: "maxQrDataLength";
    }
  | {
      kind: "number";
      min?: number;
      max?: number;
      allowNegative?: boolean;
      integer?: boolean;
      /** The value must be greater than `min`, not equal to it. */
      exclusiveMin?: boolean;
      /** The upper bound is read from this field of the Limits in force, so it follows custom Limits. */
      maxFromLimit?: "maxImageWidthMm";
    }
  | { kind: "boolean" }
  | { kind: "enum"; values: readonly string[] }
  | { kind: "styledText" }
  | { kind: "imageData" }
  | { kind: "children"; nonEmpty?: boolean }
  | { kind: "listItems" }
  | {
      kind: "tableColumns";
      /** Defaults for a Table_Column's optional options (Requirement 16.2). Metadata only, never applied. */
      columnDefaults?: { priority: number; minWidth: number };
    }
  | { kind: "tableRows" };

export interface OptionDefinition {
  name: string;
  kind: OptionKind;
  required: boolean;
  default?: unknown;
  description: string;
  /** True for the shared Indent option, measured in Character_Cells. */
  indentUnit?: boolean;
}

export interface PartDefinition {
  name: string;
  description: string;
  isContainer: boolean;
  options: readonly OptionDefinition[];
  requiresNonEmptyChildren?: boolean;
  /** False only for `cut`. */
  allowsPriorityAndVariants: boolean;
}

/** Shared Indent option (Requirement 17.1). Written once, reused by Part definitions. */
export const indentOption = {
  name: "indent",
  kind: { kind: "number", min: 0, integer: true },
  required: false,
  default: 0,
  description: "Character_Cells to shift content right.",
  indentUnit: true,
} as const satisfies OptionDefinition;
