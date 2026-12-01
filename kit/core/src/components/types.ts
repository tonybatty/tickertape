import type { GroupPart } from "../types.js";

/** The facts about the paper that a piece needs. All sizes are in dots. */
export interface ComponentContext {
  readonly contentWidth: number;
  readonly cellWidth: number;
  readonly lineHeight: number;
  readonly dotsPerMm: number;
  /** Worked out with `metrics(contentWidth, font)` and nowhere else. */
  readonly columns: number;
}

/** A named text style. It is never a size. */
export type Role = "title" | "heading" | "body";

/** `upper` applies to the letters a to z only, so a skin never changes a text's length. */
export interface RoleStyle {
  bold: boolean;
  upper: boolean;
}

/** Plain data. A piece reads from it and never asks which skin it is. */
export interface Skin {
  id: string;
  label: string;
  roles: Record<Role, RoleStyle>;
  /** Piece name, then field, then the mark. */
  marks: Record<string, Record<string, string>>;
}

declare const accepted: unique symbol;
/** A skin that `defineSkin` checked. A plain `Skin` is not assignable to it. */
export type AcceptedSkin = Skin & { readonly [accepted]: true };

export interface SkinError {
  skin: string;
  piece: string;
  field: string;
  message: string;
}

export type ComponentOption =
  | { name: string; kind: "text"; required: boolean; min: number; max: number; description: string }
  | { name: string; kind: "integer"; required: boolean; min: number; max: number; description: string }
  | { name: string; kind: "boolean"; required: boolean; default?: boolean; description: string }
  | { name: string; kind: "choice"; required: boolean; values: readonly string[]; default?: string; description: string }
  | {
      name: string;
      kind: "rows";
      required: boolean;
      min: number;
      max: number;
      fields: readonly ComponentOption[];
      description: string;
    };

/** A mark a piece asks of every skin, with the exact number of cells it must fill. */
export interface SkinField {
  field: string;
  cells: number;
  description: string;
}

export interface WiderPaper {
  behaviour: "fills" | "keeps-size";
  /** Plain words, shown to developers. */
  says: string;
}

export interface ComponentDefinition {
  name: string;
  description: string;
  /** `priority` is implicit and added by `toCustomPart`. */
  options: readonly ComponentOption[];
  skinFields: readonly SkinField[];
  widerPaper: WiderPaper;
  /** Pure. Reads only its arguments. */
  build(options: Record<string, unknown>, skin: AcceptedSkin, context: ComponentContext): GroupPart;
  /** The text options that must appear on the paper. */
  textOf(options: Record<string, unknown>): readonly string[];
  /** One fixed, readable option set for the gallery. */
  sample: Record<string, unknown>;
}
