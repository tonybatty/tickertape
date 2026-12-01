# Design Document

## Overview

The Receipt Document feature lives in `kit/core` and gives tickertape one contract for describing a receipt: a versioned document made of an ordered list of named Parts. The design centers on a single artifact, the **Part Registry**, built from **Part Definitions**. Everything else — the Zod validation schema, the derived TypeScript types, the JSON Schema for agents, and the property-based test arbitraries — is generated from that one registry, so a new Part only needs one new definition.

Layout, printing, and the Station are out of scope. This design covers the document model, validation, the Builder, JSON Schema output, configurable Limits, Custom Part expansion, the fixed set of standard Parts (Requirement 14), Styled_Runs (Requirement 15), Tables (Requirement 16), Indent (Requirement 17), QR_Code (Requirement 18) and Cut (Requirement 19). Because the standard Part names here are the ones the `receipt-layout` spec consumes, the Part Registry is also the source of those names.

The following items named in the requirements introduction belong to `receipt-layout`, not this spec, and are explicitly out of scope here: layout handling for QR_Code and Cut Parts; the Table_Column width setting (this spec gives Table_Column only a Priority and a minimum width, no width setting); and the layout Length_Budget rule for Parts that carry no Priority (Cut). This design only fixes the document shape those follow-ups build on.

## Schema library choice

**Decision: use [Zod v4](https://zod.dev) as the schema library, and hand-write a small arbitrary generator over the same Part Definition metadata rather than adopting a third-party Zod-to-fast-check adapter.**

Requirement 2 asks for one definition per Part that drives four things: the Validator, the TypeScript types, the JSON Schema, and the property-based test inputs. Zod v4 covers three of those natively:

- **Validator**: `z.object(...)`/`z.discriminatedUnion(...)` schemas are the Validator. Zod returns a `SafeParseResult` rather than throwing, which matches the `Validation_Result` shape required by Requirement 3.8.
- **TypeScript types**: `z.infer<typeof schema>` derives types directly from the schema, satisfying Requirement 2.3 with no separate `.d.ts` files.
- **JSON Schema**: Zod v4 ships a built-in `z.toJSONSchema(schema)` ([zod.dev/json-schema](https://zod.dev/json-schema)), removing the need for a separate schema-generation library (Requirement 2.4, 12.1–12.3). Recursive types (Container Parts, Variants) are defined with `z.lazy()` and registered by reference; `toJSONSchema` supports this via `cycles: "ref"` so the recursive Part reference becomes a `$ref` in the output.
- **Property-based test inputs**: Zod v4 has no built-in arbitrary generator. The community adapter `zod-fast-check` was evaluated and rejected: its README lists `lazy` and `intersection` as unsupported, and recursive Container/Variant Parts require `z.lazy()` to type-check at all, which would silently break Test Input generation for every container-shaped Part. It also targets the Zod 3 generic signature (`ZodSchema<Output, ZodTypeDef, Input>`), not the Zod 4 API.

  Instead, the design adds one small, hand-written function, `partArbitrary(definition, limits)`, that reads the *same* Part Definition metadata (option name, kind, limits, whether a Part is a container) that feeds the Zod schema and JSON Schema, and builds a `fast-check` `Arbitrary` directly. This keeps "one definition drives every output" true without taking on a dependency whose feature set doesn't cover this document's one genuinely recursive shape. The function stays small because it only needs to handle the closed set of option kinds declared in Requirement 2.1 (string, number, boolean, enum, styled text, image data, child-Part list, listItem list, table columns, table rows), not arbitrary Zod schemas.

This keeps the number of runtime dependencies small: `zod` for validation/types/JSON Schema, `fast-check` for the test arbitraries and the property tests themselves (already the project's PBT library of choice per the testing strategy below). No AJV, no separate JSON Schema authoring, no standalone type declarations.

## Architecture

```mermaid
graph TD
    PD[Part Definitions] --> PR[Part Registry]
    PR --> VAL[Validator: zod schemas]
    PR --> TYP["TypeScript types (z.infer)"]
    PR --> JSG["JSON Schema (z.toJSONSchema)"]
    PR --> GEN["Test Input Generator (partArbitrary)"]
    PR --> BLD[Builder]

    APP[Application code] -->|Custom_Part defs| EXP[Expander]
    EXP --> VAL
    BLD --> VAL

    RAW[Unknown input] --> VAL
    VAL --> RD[Receipt_Document]
    VAL --> VE["Validation_Error[]"]
```

- **Part Definitions** are plain data objects (one per Part, e.g. `textLine`, `bar`, `image`, `group`, `listItem`). Each declares its name, its options (type, limits, required/optional, default), and whether it is a Container Part.
- **Part Registry** is a `Map<string, PartDefinition>` built once from the list of all Part Definitions, plus the two cross-cutting options every Part gets (`priority`, `variants`) from Requirement 7.
- **Validator** is generated by walking the registry and building one Zod schema per Part, combined into a discriminated union on the Part name, wrapped in a recursive `ReceiptDocument` schema.
- **Builder** is a thin wrapper: one function per Part Definition that calls the Part's Zod schema's `safeParse` and returns a `Validation_Result`.
- **Schema_Generator** calls `z.toJSONSchema` on the root document schema.
- **Test_Input_Generator** is `partArbitrary`, described above, plus a `receiptDocumentArbitrary(limits)` that composes Part arbitraries into whole documents respecting the Part-count Limit.
- **Expander** is a separate pass over a raw (unvalidated-by-registry) tree that replaces Custom Part nodes before the result is handed to the Validator.

## Components and Interfaces

### Part Definition

```ts
type OptionKind =
  | { kind: "string"; maxLength?: number; nonEmpty?: boolean }
  | { kind: "number"; min?: number; max?: number; allowNegative?: boolean; integer?: boolean }
  | { kind: "boolean" }
  | { kind: "enum"; values: readonly string[] }
  | { kind: "styledText" }                 // non-empty list of Styled_Runs (Requirements 15, 10.1)
  | { kind: "imageData" }
  | { kind: "children"; nonEmpty?: boolean } // ordered list of child Parts (Container_Part)
  | { kind: "listItems" }                  // ordered, non-empty list of listItem Parts (Requirement 14.4)
  | { kind: "tableColumns" }               // ordered, non-empty list of Table_Column (Requirement 16.1)
  | { kind: "tableRows" }                  // ordered, non-empty list of Table_Row (Requirement 16.7)

interface OptionDefinition {
  name: string;
  kind: OptionKind;
  required: boolean;
  default?: unknown;
  description: string;
  indentUnit?: boolean; // true for the shared Indent option, measured in Character_Cells (Requirement 17)
}

interface PartDefinition {
  name: string;
  description: string;
  isContainer: boolean;
  options: readonly OptionDefinition[];
  requiresNonEmptyChildren?: boolean; // Requirement 10.2
  allowsPriorityAndVariants: boolean; // false only for cut (Requirements 7.1, 7.2, 19.1)
}
```

Every `PartDefinition` whose `allowsPriorityAndVariants` is true gets two more options merged in by the registry builder, matching Requirement 7:

```ts
interface ImplicitOptions {
  priority?: number; // integer within limits.priorityRange
  variants?: PartInstance[]; // same Part name as parent, validated recursively under the same Limits
}
```

`cut` is the only Part with `allowsPriorityAndVariants: false`: its schema is `z.strictObject({ name: z.literal("cut") })` with no other keys, so a `priority`, `variants`, `indent` or any other option on a cut Part is an `unrecognized_keys` issue at that option's Path (Requirements 19.1, 19.2, 17.3). Because the implicit options are merged in exactly one place (the registry builder), adding or changing the Priority/Variants shape is a single edit that the Validator, types, JSON Schema and Test_Input_Generator all pick up (Requirement 2.6).

### Part Registry

```ts
interface PartRegistry {
  readonly definitions: ReadonlyMap<string, PartDefinition>;
  get(name: string): PartDefinition | undefined;
  readonly names: readonly string[];
}

function buildRegistry(definitions: readonly PartDefinition[]): PartRegistry;
```

`buildRegistry` is called once per module with the full list of standard Part Definitions (text line, blank line, bar, image, group, list, list item, table, qr code, cut), and throws at module load if two definitions share a name — a programmer error, not a runtime Validation_Error.

### Standard Part definitions

The registry contains exactly these ten Part_Definitions, matching Requirement 14.1: `textLine`, `blankLine`, `bar`, `image`, `group`, `list`, `listItem`, `table`, `qrCode`, `cut`. Each is a `PartDefinition` data object; the TypeScript option shapes below are the `z.infer` result of the schema generated from that definition (Requirement 2.3), shown concretely so the option names, kinds and defaults are unambiguous. The shared Indent option (`indent?: number`, Character_Cells, default 0) is present only on the Parts listed in Requirement 17.1 and is written once as a reusable `OptionDefinition`, not repeated per Part.

```ts
// Shared building blocks
interface StyledRun { text: string; bold: boolean } // exactly these two keys (Requirement 15.1); matches receipt-layout StyledRun
type StyledText = readonly StyledRun[];              // non-empty (Requirement 15.3)
const indentOption: OptionDefinition = {
  name: "indent", kind: { kind: "number", min: 0, integer: true }, required: false,
  default: 0, description: "Character_Cells to shift content right.", indentUnit: true,
}; // Requirement 17.1 (textLine, bar, image, group, list, table, qrCode only)

// textLine (Requirements 14.2, 17.1)
interface TextLinePart { name: "textLine"; text: StyledText; indent?: number; priority?: number; variants?: TextLinePart[] }

// blankLine — no content options, no indent (Requirement 17.3)
interface BlankLinePart { name: "blankLine"; priority?: number; variants?: BlankLinePart[] }

// bar (Requirement 5, 17.1) — value accepts negative finite numbers
// value option: { kind: "number", min: -1_000_000_000, max: 1_000_000_000, allowNegative: true } (inclusive; Requirement 5.3)
// NaN, Infinity and -Infinity are rejected
interface BarPart { name: "bar"; value: number; indent?: number; priority?: number; variants?: BarPart[] }

// image (Requirement 6, 17.1)
interface ImagePart {
  name: "image";
  image: ImageData;                       // encoded data + width/height/byteSize
  alignment?: "left" | "center" | "right"; // default "left" (6.7)
  fill?: boolean;                          // default false (6.8); fill takes precedence over widthMm (6.12)
  widthMm?: number;                        // positive finite, <= maxImageWidthMm (6.9, 6.10)
  indent?: number;
  priority?: number; variants?: ImagePart[];
}

// group — Container_Part, needs at least one child (Requirement 10.2, 17.1)
interface GroupPart { name: "group"; children: PartInstance[]; indent?: number; priority?: number; variants?: GroupPart[] }

// listItem — only valid inside a list's items (Requirements 14.3, 14.6); no indent (17.3)
interface ListItemPart { name: "listItem"; text: StyledText; children?: PartInstance[]; priority?: number; variants?: ListItemPart[] }

// list (Requirements 14.4, 14.7, 17.1)
interface ListPart {
  name: "list";
  items: ListItemPart[];                   // at least one (14.4); only listItem Parts (14.5)
  markerStyle?: "numbered" | "bullet";     // default "bullet" (14.7, 14.8)
  indent?: number;
  priority?: number; variants?: ListPart[];
}

// table — NOT a Container_Part; cells are Styled_Text, not Parts (Requirement 16, 17.1)
interface TableColumn { priority?: number; minWidth?: number } // no width setting (requirements intro); defaults declared on the table definition (16.2)
// table definition defaults for each TableColumn: priority = 50, minWidth = 1 (Requirement 16.2)
type TableRow = readonly StyledText[];     // one or more cells (16.9, 16.10)
interface TablePart {
  name: "table";
  columns: TableColumn[];                  // non-empty (16.5), <= maxTableColumns (16.6)
  rows: TableRow[];                        // non-empty body rows (16.7, 16.8)
  headerRows?: TableRow[];                 // non-empty if present (16.7, 16.8)
  footerRows?: TableRow[];                 // non-empty if present (16.7, 16.8)
  indent?: number;
  priority?: number; variants?: TablePart[];
}

// qrCode — only data and indent (Requirement 18.4, 17.1)
interface QrCodePart { name: "qrCode"; data: string; indent?: number; priority?: number; variants?: QrCodePart[] }

// cut — no options at all, no priority, no variants, no indent (Requirement 19.1)
interface CutPart { name: "cut" }
```

These shapes are described by the Part Definition `options` arrays; the design does not hand-write the interfaces above (they are `z.infer` outputs). A few rules need handling beyond a single-option schema and are enforced in the same cross-cutting walk as the structural Limits:

- **`listItem` placement** (Requirements 14.5, 14.6): the `list.items` option uses `{ kind: "listItems" }`, whose schema accepts only Parts whose name is `listItem`; a non-`listItem` Part there is an error at that Part's Path. A `listItem` appearing anywhere else (top level, inside a `group`'s `children`, inside a Variant) is rejected because `listItem` is excluded from the general Part union used for `children` and top-level `parts`; it is reachable only through `listItems`.
- **`table` is not a container**: its `columns`/`rows`/`headerRows`/`footerRows` use `{ kind: "tableColumns" }` and `{ kind: "tableRows" }`, each cell validated as `styledText`. Empty `columns`, `rows`, `headerRows` or `footerRows` lists, and a row with no cells, are rejected (16.5, 16.8, 16.10). A cell of only spaces is accepted (16.12). Rows with more or fewer cells than columns are accepted and left to `receipt-layout` (16.11).
- **Indent exclusivity** (Requirement 17.3): `blankLine`, `listItem` and `cut` have no `indent` option in their definitions, so an `indent` key on them is an `unrecognized_keys` error.

### Validator

```ts
interface Limits {
  maxParts: number;
  maxConsecutiveBlankLines: number;
  maxNestingDepth: number;
  maxTextLength: number;        // Unicode code points per Styled_Text (Requirement 15.5)
  maxImageDimension: number;    // dots, width and height (Requirement 6.4)
  maxImageBytes: number;        // Requirement 6.5
  maxImageWidthMm: number;      // Requirement 6.10
  maxIndent: number;            // Character_Cells (Requirement 17.2)
  maxQrDataLength: number;      // UTF-8 bytes (Requirement 18.3)
  maxTableColumns: number;      // Table_Columns per Table (Requirement 16.6)
  maxTableCells: number;        // cells across header + body + footer rows (Requirement 16.13)
  maxExpansionDepth: number;
  priorityRange: { min: number; max: number };
}

const DEFAULT_LIMITS: Limits = {
  maxParts: 2000,
  maxConsecutiveBlankLines: 20,
  maxNestingDepth: 32,
  maxTextLength: 2000,
  maxImageDimension: 4096,
  maxImageBytes: 5_000_000,
  maxImageWidthMm: 200,
  maxIndent: 64,
  maxQrDataLength: 2953,
  maxTableColumns: 16,
  maxTableCells: 4000,
  maxExpansionDepth: 10,
  priorityRange: { min: 0, max: 100 },
};

interface ValidationError {
  path: readonly (string | number)[];
  message: string;
  suggestion?: string;
}

type ValidationResult =
  | { ok: true; document: ReceiptDocument }
  | { ok: false; errors: readonly ValidationError[] };

function validate(
  input: unknown,
  registry: PartRegistry,
  limits?: Partial<Limits>,
): ValidationResult;
```

`validate` is the single entry point used by the Builder, the Expander's output check, and application code. Internally it:

1. Checks `input` is a plain object with a supported `version` field (Requirement 1.4); returns a single error otherwise. Non-object/null/array inputs (Requirement 3.7) fail the same way — `z.object(...).safeParse` on a non-object already returns a Zod issue, which is mapped to a `ValidationError` at the root path (`[]`).
2. Builds the per-Part Zod schema from the registry (cached per registry + limits combination).
3. Runs `rootSchema.safeParse(input)`.
4. Walks all Zod issues from `safeParse`'s `error.issues`, maps `issue.path` to `ValidationError.path`, and for `unrecognized_keys`/`invalid_value` issues on Part names and option names, computes Levenshtein edit distance (≤ 2) against the registry's known names to fill `suggestion` (Requirement 3.6).
5. Caps the mapped error list at 100 (Requirement 3.5) — Zod is configured with `{ abort: false }` equivalent behavior (collect-all) via `z.config` / per-schema `error` collection; if Zod's own issue count exceeds 100 the extra issues are dropped after mapping, not before, so the first 100 *reported* problems are preserved in document order.
6. Separately checks structural rules that cross multiple Parts and so don't fit naturally as a single-node Zod refinement: max Part count including nested Parts and Variants (9.4), consecutive blank-line run length (9.5), nesting depth with early stop (9.6). These run as a post-order tree walk over the parsed-but-not-yet-limit-checked structure, each producing `ValidationError`s in the same shape.
7. Defensive wrapping: the entire `validate` body runs inside a `try { ... } catch { return failure } `, so a getter that throws or a value Zod itself chokes on (Requirement 3.8) always yields a `ValidationResult` instead of propagating. Circular references are caught earlier: step 1's object check walks the top two levels only; deep circularity is caught by the nesting-depth walk in step 6, which tracks visited object identity and treats a repeat as "exceeds max nesting depth" rather than recursing forever.

Zod schemas are built with `z.strictObject` (not `z.object`) so unknown options produce `unrecognized_keys` issues (Requirement 3.2), and required options missing from the input produce `invalid_type` issues at the Part's path (Requirement 3.4). Optional options are declared with `.optional()` and *not* `.nullable()`, so an explicit `null`/`undefined` value is itself a type-mismatch issue (Requirement 4.2), while an absent key is simply not present (Requirement 4.1). `z.strictObject` plus the TypeScript types compiled with `exactOptionalPropertyTypes: true` (already set in `tsconfig.base.json`) keeps absent-vs-undefined distinct at both the type and runtime level, which is what makes Requirement 4.4 ("no null or undefined at any depth") checkable: the Builder only ever calls `Object.assign`/spread with keys it knows are defined, never writing `undefined` into the object.

### Builder

```ts
interface Builder {
  // one function per Part Definition, named after the Part, e.g.:
  textLine(options: TextLineOptions): PartBuildResult<"textLine">;
  bar(options: BarOptions): PartBuildResult<"bar">;
  group(options: GroupOptions): PartBuildResult<"group">;
  // ...

  document(parts: readonly PartBuildResult<string>[], options?: { version?: string }): ValidationResult;
}

type PartBuildResult<Name extends string> =
  | { ok: true; part: PartInstance & { name: Name } }
  | { ok: false; errors: readonly ValidationError[] };
```

Each Part-building function is generated once from the registry (not one hand-written function per Part), calls that Part's Zod schema's `safeParse`, strips `undefined`-valued optional keys before returning (Requirement 4.3), and returns a `PartBuildResult`. Where a Part Definition option is `{ kind: "styledText" }` (and for each cell of a table), the Builder accepts either a `StyledText` array or a plain `string`; a plain string is normalized to `[{ text: string, bold: false }]` before `safeParse` (Requirement 11.7). This normalization is a Builder-only convenience: the Validator still rejects a plain string where Styled_Text is expected (Requirement 15.2), so a string reaches Styled_Text shape only through the Builder. Building a `textLine` from `"hi"` therefore produces a Part deeply equal to building it from `[{ text: "hi", bold: false }]` (Requirement 13.13). `builder.document(...)` takes already-built parts (Requirement 11.6 — only `{ ok: true }` results are accepted; passing a failed result is a type error, not a runtime one, because `PartBuildResult` success and failure are a discriminated union) and runs the whole assembled tree through `validate` with the current version identifier (Requirement 11.2), returning the same `ValidationResult` the Validator uses elsewhere (Requirement 11.4). Because the Builder routes through `validate`, Requirement 11.5 (Builder output is accepted by the Validator under the Limits given to the Builder) holds by construction rather than needing a separate guarantee.

### Schema_Generator

```ts
function generateJsonSchema(registry: PartRegistry, limits?: Partial<Limits>): object;
```

Builds the same root Zod schema `validate` uses and calls `z.toJSONSchema(rootSchema, { cycles: "ref" })`. Each Part's `description` and each option's `default` are attached to the Zod schema via `.describe()` / `.meta({ default })` at schema-build time so they appear in the generated JSON Schema automatically (Requirement 2.7, 12.2). Custom Parts never have Zod schemas registered, so they cannot appear in the output (Requirement 12.4). Numeric Limits that JSON Schema can express (string `maxLength`, number `minimum`/`maximum`, array `maxItems`) are threaded into the per-Part schema build the same way `validate` threads them, so a non-default `limits` argument changes the emitted JSON Schema (Requirement 12.5).

### Test_Input_Generator

```ts
function partArbitrary(
  definition: PartDefinition,
  registry: PartRegistry,
  limits: Limits,
  depth: number,
): fc.Arbitrary<PartInstance>;

function receiptDocumentArbitrary(
  registry: PartRegistry,
  limits?: Partial<Limits>,
): fc.Arbitrary<ReceiptDocument>;
```

`partArbitrary` switches on each option's `OptionKind` and builds the matching `fast-check` arbitrary from the *same* Part Definition metadata the Validator and JSON Schema use (Requirement 2.5):

- `string` → `fc.string({ maxLength })` (non-empty where the definition says so, e.g. `qrCode.data`);
- `number` → `fc.integer({ min, max })` or `fc.double` (finite, honoring `allowNegative` for `bar.value` and `integer` for `indent`/`widthMm`);
- `boolean` → `fc.boolean()`;
- `enum` → `fc.constantFrom(...values)` (covers both `alignment` values and both `markerStyle` values);
- `styledText` → a non-empty `fc.array` of `{ text: fc.string({ minLength: 1 }), bold: fc.boolean() }`, with `fc.boolean()` guaranteeing Styled_Runs of both `bold` values appear across a sample (Requirement 2.8);
- `imageData` → the existing arbitrary that keeps declared `byteSize` consistent with the encoded payload and `width`/`height` within `maxImageDimension`, so generated images are valid by construction;
- `children`/`listItems` → recursive `fc.array` of `partArbitrary` (constrained to `listItem` for `listItems`), non-empty where required;
- `tableColumns` → non-empty `fc.array` (length `1..maxTableColumns`) of `{ priority?, minWidth? }`;
- `tableRows` → non-empty `fc.array` of rows, each a non-empty `fc.array` of `styledText` cells, used for `rows` and, via each optional option being generated both present and absent, for `headerRows` and `footerRows` too (Requirement 2.8).

Each optional option is wrapped so it is sometimes present and sometimes absent (`fc.option(..., { nil: undefined })` then dropped when `undefined`), which is how Requirement 2.8's "each optional option both present and absent" is met. Recursion into `children`/`variants`/`items` bottoms out at `depth >= limits.maxNestingDepth`. `cut` generates `{ name: "cut" }` with no extra keys; `qrCode` generates `data` plus optional `indent`.

`receiptDocumentArbitrary` picks a random subset and order of registered Part names, generates each with `partArbitrary`, and caps the total generated Part count (including nested Parts and Variants) at `limits.maxParts` so generated documents are valid Limits-wise by construction, which is what Requirements 13.5 and 13.8 need (Builder/Expander output from generator input should validate). A separate `allPartsDocumentArbitrary(limits)` generates a document that contains at least one of every registered Part name (including `table`, `qrCode` and `cut`), used by the coverage and all-Parts properties below (Requirements 13.11, 13.12).

Because `partArbitrary` is driven entirely by the Part Definition metadata rather than a hand-maintained per-Part generator, a Part or option added to the registry is generated automatically; conversely, a Part or option the generator cannot handle shows up as a Part name never produced or an option never present in a sample, which is exactly what the coverage property (Requirement 13.11) detects.

### Expander

```ts
interface CustomPartDefinition {
  name: string;
  expand: (options: Record<string, unknown>) => unknown; // should return standard Parts
}

function expand(
  document: unknown,
  customParts: readonly CustomPartDefinition[],
  registry: PartRegistry,
  limits?: Partial<Limits>,
): ValidationResult;
```

`expand` walks the raw input tree looking for nodes whose `name` matches a `CustomPartDefinition` (not a `PartRegistry` entry), at any depth, and replaces each with the result of calling `expand(options)`, wrapped in a `try/catch` per Custom Part so one throwing definition produces a `ValidationError` at that Part's Path (and a `false` result) without aborting the rest of the walk (Requirement 8.7). Expansion results that *themselves* contain Custom Parts are expanded again, up to `limits.maxExpansionDepth`; exceeding it, or pushing the running Part count over `limits.maxParts`, produces a `ValidationError` at the offending Custom Part's Path (8.5, 8.6). Once no Custom Parts remain, the fully-expanded tree is passed to `validate`, so the final `ValidationResult` is guaranteed to contain only registry Parts (Requirement 8.3) and to run every Requirement 3–9 rule (Requirement 10.3). The plain `validate` function separately rejects any raw Custom Part name it encounters directly (Requirement 8.8, 10.4) by checking the name against the registry before checking it against `customParts` — `validate` never receives a `customParts` list, so any name not in the registry is always unrecognized to it.

## Data Models

```ts
interface ReceiptDocument {
  version: string;
  parts: readonly PartInstance[];
}

interface PartInstance {
  name: string;
  options: Record<string, unknown>; // shape depends on PartDefinition; children nest here
  priority?: number;
  variants?: readonly PartInstance[];
}
```

`PartInstance` is the runtime shape; the precise per-Part TypeScript type (e.g. `TextLinePart`, `BarPart`) is `z.infer` of that Part's generated schema, and `ReceiptDocument["parts"]` is typed as the union of all registered Part types rather than the loose shape above (the loose shape is shown here because it is register-independent; the generated union is what the Builder and application code actually see).

Styled text, used by `textLine`, `listItem` and every table cell, is modeled as:

```ts
interface StyledRun { text: string; bold: boolean } // exactly these keys (Requirement 15.1), identical to receipt-layout's StyledRun
type StyledText = readonly StyledRun[];              // non-empty; runs kept in input order (Requirements 15.3, 15.6)
```

Tables carry columns and rows rather than child Parts:

```ts
interface TableColumn { priority?: number; minWidth?: number } // Priority + minimum width only; no width setting
type TableRow = readonly StyledText[];                          // ordered cells, each cell a Styled_Text
```

Image_Data is modeled as:

```ts
interface ImageData {
  data: string; // base64-encoded bytes, no external reference (Requirement 6.6)
  width: number;
  height: number;
  byteSize: number; // declared size, checked against decoded length
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Serialization round-trip

For all valid Receipt_Documents `d` generated by the Test_Input_Generator, `validate(JSON.parse(JSON.stringify(d)), registry).document` is deeply equal to `d`.

**Validates: Requirements 13.1**

### Property 2: Validation is idempotent

For all valid Receipt_Documents `d`, if `validate(d, registry)` succeeds with document `d1`, then `validate(d1, registry)` succeeds with a document deeply equal to `d1`.

**Validates: Requirements 13.2**

### Property 3: Validator never throws

For all arbitrary JavaScript values `x` (including values from the Test_Input_Generator, plain `fc.anything()`, and structurally-broken objects with circular references or throwing getters), calling `validate(x, registry)` returns a `ValidationResult` and does not throw.

**Validates: Requirements 3.7, 3.8, 13.3**

### Property 4: Every error has a resolvable path and a message

For all inputs `x` for which `validate(x, registry)` fails, every `ValidationError` in the result has a non-empty `message`, and its `path` resolves to a location inside `x`, or to the nearest ancestor of that location that exists in `x`.

**Validates: Requirements 3.9, 13.4**

### Property 5: Builder output from generated inputs is always valid

For all Part option sets produced by the Test_Input_Generator for a given Part Definition, building that Part (and wrapping it in a minimal document) with the Builder produces a Receipt_Document that `validate` accepts under the same Limits.

**Validates: Requirements 11.5, 13.5**

### Property 6: Valid documents contain no null or undefined

For all valid Receipt_Documents `d` produced by `validate` or the Builder, no value reachable from `d` at any depth is `null` or `undefined`.

**Validates: Requirements 4.4, 13.6**

### Property 7: Mutating a valid document to break one rule always fails validation

For all valid Receipt_Documents `d`, and for each of (a) renaming one Part to an unregistered name, (b) adding one option not declared by that Part's definition, (c) replacing one option's value with a value of the wrong type or out of its declared range, at a randomly chosen path within `d`, `validate` on the mutated document returns a failure.

**Validates: Requirements 13.7**

### Property 8: Expansion of well-behaved Custom Parts is always accepted

For all documents containing Custom_Parts at arbitrary depth, where every Custom_Part definition returns valid standard Parts and expansion stays within the expansion-depth and Part-count Limits, `expand(...)` followed by `validate(...)` succeeds.

**Validates: Requirements 8.2, 8.3, 13.8**

### Property 9: The generated JSON Schema accepts every valid document

For all valid Receipt_Documents `d` produced by the Test_Input_Generator, `d` validates successfully against the JSON Schema produced by `generateJsonSchema(registry)` (checked with a JSON Schema validator used only in the test suite, e.g. `ajv`, as a test-time oracle — not a runtime dependency of `kit/core`).

**Validates: Requirements 12.1, 13.9**

### Property 10: Near-miss Part names get a close suggestion

For all valid Receipt_Documents `d` and all Parts within `d`, replacing that Part's name with a one-character mutation that is not itself a registered name produces a failure whose `ValidationError` at that Part's path has a `suggestion` equal to a registered name within edit distance 1 of the mutated name.

**Validates: Requirements 3.6, 13.10**

### Property 11: The generator covers every Part and every option

For all Part_Definitions in the Part_Registry, a fixed-size sample of `allPartsDocumentArbitrary` documents (size given below) contains at least one Part of that name, and for each option declared by that definition at least one Part in the sample has that option present, so that a Part or option without Test_Input_Generator support fails this property.

**Validates: Requirements 2.8, 13.11**

### Property 12: Core properties hold for documents containing every Part

For all Part names in the Part_Registry, including `table`, `qrCode` and `cut`, the round-trip (Property 1), idempotence (Property 2), no-throw (Property 3) and Builder-validity (Property 5) checks succeed on generated documents that contain that Part.

**Validates: Requirements 13.12**

### Property 13: Plain-string Styled_Text shorthand equals a single unbolded run

For all strings `s` accepted as Styled_Run text, building a `textLine` from the plain string `s` produces a Part deeply equal to building the `textLine` from the Styled_Text `[{ text: s, bold: false }]`.

**Validates: Requirements 11.7, 13.13**

The sample size for Property 11 is 500 generated documents; with every optional option wrapped in `fc.option`, 500 documents give each option a present-and-absent appearance with overwhelming probability while keeping the test fast.

#### Property reflection

The prework below originally surfaced more candidate properties than are listed above; several were folded together because one subsumes or directly implies another:

- Per-Requirement properties about individual error conditions (unregistered Part name, undeclared option, wrong type, missing required option — Requirements 3.1–3.4) are all instances of the single "mutate a valid document, expect failure" shape, so they are combined into **Property 7** with three mutation kinds rather than four separate properties.
- A property about the 100-error cap (Requirement 3.5) was considered but dropped as a dedicated correctness property: it is better tested as a targeted unit/edge-case test with a document deliberately constructed to have more than 100 problems, since "the cap is exactly 100" is a specific example, not a universal relationship that varies meaningfully with random input.
- "Image byte size matches declared size" and "image dimensions within Limits" (Requirement 6) were considered as two more properties, but both are just instances of **Property 7**'s "value out of declared range" mutation, applied to image options, so no separate property is listed — they're covered by unit tests for the specific image-decoding edge cases (Requirement 6.2, 6.3) instead, since those involve a concrete decode step rather than a range check.
- Priority range checks and Variant-recursion checks (Requirement 7) are likewise covered by **Property 7** (an out-of-range Priority is a "value out of declared range" mutation) and by **Property 2**/the recursive structure of the Test_Input_Generator (Variants are just Parts, so every property about Parts already applies to Variants once the generator produces them at nested positions).

## Error Handling

- `validate`, `expand`, and every Builder function return a `ValidationResult`/`PartBuildResult` rather than throwing; this is the only error-reporting channel in the public API.
- Internal exceptions (a throwing getter on the input, a `JSON.stringify`-unsafe circular structure reaching code that doesn't expect it, an unexpected Zod internal error) are caught at the top of `validate` and `expand` and converted into a single `ValidationError` at the root path with a generic message, so callers never see an unhandled rejection or thrown error (Requirement 3.8, 8.7).
- Depth-limited recursion (nesting depth, expansion depth) is enforced with an explicit counter passed down the recursive walk, not relied on to fail via a stack overflow; hitting the limit stops descending and reports an error rather than continuing (Requirement 3.8, 9.6, 8.6).
- Circular object references are detected with a `WeakSet` of visited objects during the nesting-depth walk; revisiting an already-seen object is treated as exceeding nesting depth rather than looping forever.

## Testing Strategy

This feature is a strong fit for property-based testing: the Validator, Builder, Expander and Schema_Generator are pure functions over a well-defined, recursively structured input space (Parts), and Requirement 13 directly specifies thirteen correctness properties in "for all" form. Per project steering, each property above names the requirement it checks, and each property's test is named after the property (e.g. a test named `Property 11: The generator covers every Part and every option`).

**Library**: [`fast-check`](https://fast-check.dev) for property-based tests, run through `vitest` (already the project's test runner, per `vitest.config.ts`). Each property test:

- Runs a minimum of 100 iterations (`fc.assert(fc.property(...), { numRuns: 100 })` or higher where cheap).
- Is tagged with a comment referencing its design property, e.g. `// Feature: receipt-document, Property 3: Validator never throws`.
- Lives in `kit/core/test/`, matching the existing `vitest.config.ts` include glob (`kit/*/test/**/*.test.ts`).

**Unit and example-based tests** cover what properties don't, per the "Unit Testing Balance" guidance:

- Specific edge cases: empty-children Container Parts (10.2), empty list items (10.1), unsupported version identifier (1.4), image decode failure and byte-size mismatch (6.2, 6.3), the exact 100-error cap (3.5), a supplied Limits value that isn't a positive integer (9.7), consecutive-blank-line boundary at exactly the Limit and Limit+1 (9.5), a `listItem` outside a list and a non-`listItem` in `list.items` (14.5, 14.6), empty Styled_Text and empty-`text` Styled_Run (15.3, 15.4), an `indent` on a `blankLine`/`listItem`/`cut` and any option on a `cut` (17.3, 19.2), empty `table.columns`/`rows` and a cell of only spaces (16.5, 16.8, 16.12), a `markerStyle` other than `numbered`/`bullet` (14.8), empty and over-limit `qrCode.data` (18.2, 18.3), and the Table_Column-count and Table-cell-count Limits (16.6, 16.13).
- Integration points: `buildRegistry` throwing on a duplicate Part name; `generateJsonSchema` output actually parsing as JSON; the Builder's generated functions existing for every registered Part name (11.1, 11.3).
- One golden-path example per major component (Validator accepts a hand-written valid document; Builder round-trips a hand-built document through `validate`; Expander replaces a simple Custom Part) to keep a readable, debuggable baseline alongside the property tests.

No infrastructure, UI, or third-party service is involved in this feature, so no snapshot, visual-regression, or integration-against-a-live-service tests are needed — everything here is in-process logic over plain data.
