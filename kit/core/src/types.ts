import type { OptionDefinition } from "./definition.js";
import type { standardPartDefinitions } from "./parts/index.js";
import type { SUPPORTED_VERSIONS } from "./version.js";

// These types are computed from the literal types of the standard Part
// definitions, which are the same data the Zod schemas are built from. So a
// change to a definition changes the type, and no Part interface is written by
// hand (Requirement 2.3). A schema built at run time from a registry has the
// loose type `z.ZodType`, which is why `z.infer` cannot read it directly: the
// mapping below does for definition data what `z.infer` does for a schema.

/** Exactly these two keys (Requirement 15.1). */
export interface StyledRun {
  text: string;
  bold: boolean;
}
/** Non-empty (Requirement 15.3). */
export type StyledText = readonly StyledRun[];
export interface ImageData {
  data: string;
  width: number;
  height: number;
  byteSize: number;
}
export interface TableColumn {
  priority?: number;
  minWidth?: number;
}
export type TableRow = readonly StyledText[];

type Definitions = typeof standardPartDefinitions;
type Definition = Definitions[number];
type GeneralDefinition = Exclude<Definition, { name: "listItem" }>;

type Flatten<T> = { [K in keyof T]: T[K] };

type OptionValue<Kind> = Kind extends { kind: "string" }
  ? string
  : Kind extends { kind: "number" }
    ? number
    : Kind extends { kind: "boolean" }
      ? boolean
      : Kind extends { kind: "enum"; values: infer V extends readonly string[] }
        ? V[number]
        : Kind extends { kind: "styledText" }
          ? StyledText
          : Kind extends { kind: "imageData" }
            ? ImageData
            : Kind extends { kind: "children" }
              ? readonly Part[]
              : Kind extends { kind: "listItems" }
                ? readonly ListItemPart[]
                : Kind extends { kind: "tableColumns" }
                  ? readonly TableColumn[]
                  : Kind extends { kind: "tableRows" }
                    ? readonly TableRow[]
                    : never;

type Options<D extends { options: readonly OptionDefinition[] }> = {
  -readonly [O in D["options"][number] as O["required"] extends true
    ? O["name"]
    : never]: OptionValue<O["kind"]>;
} & {
  -readonly [O in D["options"][number] as O["required"] extends true
    ? never
    : O["name"]]?: OptionValue<O["kind"]>;
};

// Distributes over a union of definitions, so `Part` is a union of Part types.
type PartOf<D extends Definition> = D extends Definition
  ? Flatten<
      { name: D["name"] } & Options<D> &
        (D["allowsPriorityAndVariants"] extends true
          ? { priority?: number; variants?: readonly PartOf<D>[] }
          : unknown)
    >
  : never;

export type TextLinePart = PartOf<Extract<Definition, { name: "textLine" }>>;
export type BlankLinePart = PartOf<Extract<Definition, { name: "blankLine" }>>;
export type BarPart = PartOf<Extract<Definition, { name: "bar" }>>;
export type ImagePart = PartOf<Extract<Definition, { name: "image" }>>;
export type GroupPart = PartOf<Extract<Definition, { name: "group" }>>;
export type ListPart = PartOf<Extract<Definition, { name: "list" }>>;
export type ListItemPart = PartOf<Extract<Definition, { name: "listItem" }>>;
export type TablePart = PartOf<Extract<Definition, { name: "table" }>>;
export type QrCodePart = PartOf<Extract<Definition, { name: "qrCode" }>>;
export type CutPart = PartOf<Extract<Definition, { name: "cut" }>>;

/** Any Part allowed at the top level and in `children`: every Part except `listItem`. */
export type Part = PartOf<GeneralDefinition>;

export interface ReceiptDocument {
  version: (typeof SUPPORTED_VERSIONS)[number];
  parts: readonly Part[];
}
