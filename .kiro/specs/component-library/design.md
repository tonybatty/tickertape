# Design Document

## Overview

The component library is ten custom parts in `kit/core/src/components/`. Each is a Component_Definition that `expand` turns into one `group` of standard Parts. After that, the existing `layout` and `render` do all the work.

```
document with custom parts
   --expand(doc, componentParts(skin), registry, limits, contextFor(profile).context)-->
document of standard Parts (one group per piece)
   --layout(doc, profile, { lengthBudgetMm })--> Page
   --render(page, profile)--> Bitmap
```

A piece draws no dots. It chooses text, rule characters, a `table` and `bar` Parts, and works out indents from the columns of the paper. So it cannot draw outside its box, and it gets wrapping, the length budget, the Placement_Offset and the paper-width rules from `layout` as they are.

A Skin is data. A piece reads Role styles and Marks from the skin it is built for, and never asks which skin it is. Two skins ship: `everyday` and `halloween`.

Every piece is tested by one generated suite, `describeComponent(definition)`, at 384, 512 and 576 dots in both skins. A gallery script draws every piece and the pictures are committed as goldens.

Only two existing files change: `kit/core/src/expand.ts` (one optional argument, Requirement 1) and `kit/core/src/index.ts` (exports). Layout, raster and the standard Parts stay as they are.

The Story dispenser and the Morning Paper will use these pieces. This spec decides nothing about either app.

## Research

These facts come from reading `kit/core/src/`. Each one shapes the design.

1. **`expand` cannot see the paper.** `CustomPartDefinition.expand` is `(options) => unknown` (`kit/core/src/expand.ts`). A masthead needs the number of columns to fill, and a field needs it to count dots. Layout knows the width, but expansion runs before layout. The smallest change is an optional fifth argument to `expand`, passed as the second argument to each definition's `expand`. Both are optional and typed `unknown`, so every existing caller and test is unchanged. The app calls `contextFor(profile)` and passes the result to `expand` and the same profile to `layout`, so the two agree. `contextFor` calls `validateProfile` and `metrics`, so columns come from dots in one place.
2. **Parts have no size and no Role.** `StyledRun` is `{ text, bold }`, and `textLine` has `text` and `indent` only. There is no larger text and no alignment. So a Role is only a skin style: bold or not, and upper case or not. A masthead title is not larger than body text. It is set apart by bold, case, an ornament row and a heavy rule. Centring is an `indent` worked out from columns, and works only for text that fits on one line.
3. **`expand` does not check a custom part's options.** It passes `options` through and turns a thrown error into `Custom_Part "<name>" failed to expand: <message>` at the part's path. Each piece therefore checks its own options with one shared `checkOptions`, which throws a clear message.
4. **A `group` is a unit for the length budget.** `kit/core/src/layout/budget.ts` removes or swaps a Part by its `priority`. A piece that returns one `group` with the piece's `priority` is kept or removed whole, and `layout` reports `part-removed` for it.
5. **A run of adjacent `bar` Parts shares one scale.** `layoutParts` in `kit/core/src/layout/parts.ts` joins adjacent bars with the same `indent` into one run, scaled to the largest value. A label row between two bars would split the run, and each bar would then be full length. So a bar chart prints its labels first, in a table, then one run of bars in the same order.
6. **A bar is as wide as the area it is given.** The area is the Content_Width less the `indent`, so the only way to cap a bar at 20 mm is an indent, which leaves the bar block at the right edge. The cap is `floor(20 * dotsPerMm / cellWidth)` cells.
7. **A `group` or a `textLine` wraps at the right edge, never inside it.** There is no right margin. A stub that keeps its width on wide paper therefore holds only lines that cannot wrap: each text option is limited to 30 characters, and 30 is less than 32, the columns of 384 dots in the body face.
8. **A `table` right-aligns a cell that is wholly a number** (`isNumericValue` in `kit/core/src/layout/chars.ts`) and drops its lowest-priority column when the minimum widths do not fit. The tick list and drop cap use a table so that wrapped text hangs under its first line. A tick item such as `12`, or a drop cap whose rest is a number, is set at the right. That is a small, known look, and not an error. The two minimum widths always fit in 32 columns, so no column is dropped. The generated suite would show a `column-dropped` note if one ever were.
9. **Characters.** `REQUIRED_CHARACTERS` in `kit/core/src/raster/fonts/faces.ts` is printable ASCII, `£ € ° é è ü ‘ ’ “ ” … • ☐ ☑ ☒ ✓ ✗`. Both faces have all of them. Upper case of `é` is `É`, which is not in the list, so upper case is applied to `a` to `z` only. That also keeps text length the same in every skin.
10. **Height is a sum of Rows.** `layout.widerpaper.property.test.ts` already states the rule for wider paper, and lists the notes that excuse growth (`column-dropped`, `truncated`, `image-scaled`, `qr-scaled`, `qr-unfit`). The generated suite uses the same list.
11. **Goldens.** `checkGolden(name, bitmap, dir)` in `kit/core/test/raster/golden.helpers.ts` takes a directory, so the gallery goldens can live in `kit/core/test/components/golden/`. The sample script `kit/core/scripts/render-sample.ts` shows the script shape, and `sample:raster` is wired in the root `package.json`.
12. **512 dots is not a preset.** `PROFILE_58MM` and `PROFILE_80MM` are 384 and 576 dots. The tests build a 512 dot profile by hand with a `printHeadWidth` of 576, so the Placement_Offset is 32 and the bounds check means something.

## Architecture

```mermaid
graph TD
    D[Component_Definition x10] --> CP[componentParts skin]
    S[Skin: roles + marks] --> DS[defineSkin]
    D --> DS
    DS --> CP
    CP --> E[expand + Component_Context]
    CTX[contextFor profile] --> E
    E --> L[layout]
    L --> R[render]
    D --> GS[describeComponent]
    D --> GAL[render-gallery]
    S --> GS
    S --> GAL
```

Files:

- `kit/core/src/components/types.ts`: the types below.
- `kit/core/src/components/sizes.ts`: fixed sizes in dots.
- `kit/core/src/components/context.ts`: `contextFor`.
- `kit/core/src/components/options.ts`: `checkOptions`.
- `kit/core/src/components/text.ts`: small helpers that build runs, rule rows and indents.
- `kit/core/src/components/skin.ts`: `defineSkin`.
- `kit/core/src/components/skins.ts`: `everydaySkinData` and `halloweenSkinData`, as plain data.
- `kit/core/src/components/define.ts`: `toCustomPart(definition, skin)`.
- One file for each piece: `masthead.ts`, `sectionBar.ts`, `field.ts`, `stub.ts`, `tickList.ts`, `dropCap.ts`, `ornament.ts`, `badge.ts`, `callout.ts`, `barChart.ts`.
- `kit/core/src/components/index.ts`: the ordered list, `componentParts` and the exports.
- `kit/core/test/components/`: `describeComponent.ts`, `arbitraries.ts`, one `<piece>.test.ts` for each piece, the cross-piece tests and `golden/`.
- `kit/core/scripts/render-gallery.ts` and `kit/core/scripts/gallery-document.ts`.

## Components and Interfaces

### The paper (Requirement 1)

```ts
// kit/core/src/expand.ts: one optional parameter on each side. Nothing else changes.
export interface CustomPartDefinition {
  name: string;
  expand: (options: Record<string, unknown>, context?: unknown) => unknown;
}
export function expand(document, customParts, registry, limits?, context?: unknown): ValidationResult;

// kit/core/src/components/context.ts
export interface ComponentContext {
  readonly contentWidth: number; // dots
  readonly cellWidth: number;    // dots
  readonly lineHeight: number;   // dots
  readonly dotsPerMm: number;
  readonly columns: number;      // metrics(contentWidth, font).columns
}
export function contextFor(profile: PrinterProfile): { ok: true; context: ComponentContext } | FieldFailure;
```

A piece that gets no context (or one that is not a `ComponentContext`) throws `The "<name>" piece needs the paper width. Pass contextFor(profile).context as the fifth argument of expand.` `expand` turns that into an error at the part's path.

### Roles, skins and marks (Requirements 3 and 4)

```ts
export type Role = "title" | "heading" | "body";
export interface RoleStyle { bold: boolean; upper: boolean }   // upper: a to z only
export interface Skin {
  id: string;
  label: string;
  roles: Record<Role, RoleStyle>;
  marks: Record<string, Record<string, string>>; // piece name -> field -> mark
}
declare const accepted: unique symbol;
export type AcceptedSkin = Skin & { readonly [accepted]: true };

export interface SkinError { skin: string; piece: string; field: string; message: string }
export function defineSkin(skin: Skin, definitions: readonly ComponentDefinition[]):
  { ok: true; skin: AcceptedSkin } | { ok: false; errors: readonly SkinError[] };
```

`defineSkin` runs these checks for every `skinFields` entry of every definition, and collects every error:

1. The Mark exists. Message: `Skin "halloween" has no mark for "stub" field "perforation". Add a mark of 2 cells.`
2. The Mark has exactly `cells` code points. Message: `Skin "halloween" cannot be added: the "stub" mark "perforation" is 3 cells, but it must be 2. A skin never changes a column count. Shorten or pad the mark to 2 cells.`
3. Every code point is in both `bodyFont.characters` and `smallFont.characters`. Message names the character.

A skin can have marks for pieces that have no Skin_Field, and `defineSkin` ignores them. `skins.ts` holds the two skins as plain data, `everydaySkinData` and `halloweenSkinData`. `index.ts` runs `defineSkin` on them against `COMPONENTS` to make `everydaySkin` and `halloweenSkin`. A refusal there is a programmer error and throws with the messages, and a test checks that neither throws.

Starting values, which the gallery goldens then fix:

| Piece and field | Cells | everyday | halloween |
| --- | --- | --- | --- |
| roles `title`, `heading`, `body` | | bold, bold, plain | bold and upper, bold and upper, bold |
| `masthead.motif` | 3 | `-*-` | `/^\` |
| `masthead.rule` | 1 | `=` | `#` |
| `sectionBar.rule` | 1 | `-` | `=` |
| `badge.open`, `badge.close` | 2, 2 | `[ ` and ` ]` | `<<` and `>>` |
| `callout.corner`, `callout.rule` | 1, 1 | `+` and `-` | `#` and `=` |
| `tickList.todo`, `tickList.done` | 1, 1 | `☐` and `☑` | `☐` and `✗` |
| `ornament.motif` | 3 | `~*~` | `}x{` |
| `field.leader` | 1 | `.` | `*` |
| `stub.perforation` | 2 | `- ` | `x ` |
| `barChart.axis` | 1 | `-` | `=` |
| `dropCap` | none | | |

### The definition (Requirement 2)

```ts
export type ComponentOption =
  | { name: string; kind: "text"; required: boolean; min: number; max: number; description: string }
  | { name: string; kind: "integer"; required: boolean; min: number; max: number; description: string }
  | { name: string; kind: "boolean"; required: boolean; default?: boolean; description: string }
  | { name: string; kind: "choice"; required: boolean; values: readonly string[]; default?: string; description: string }
  | { name: string; kind: "rows"; required: boolean; min: number; max: number; fields: readonly ComponentOption[]; description: string };

export interface SkinField { field: string; cells: number; description: string }

export interface WiderPaper {
  behaviour: "fills" | "keeps-size";
  says: string; // plain words, shown to developers
}

export interface ComponentDefinition {
  name: string;
  description: string;
  options: readonly ComponentOption[];     // `priority` is implicit and added by toCustomPart
  skinFields: readonly SkinField[];
  widerPaper: WiderPaper;
  build(options: Record<string, unknown>, skin: AcceptedSkin, context: ComponentContext): GroupPart;
  textOf(options: Record<string, unknown>): readonly string[];
  sample: Record<string, unknown>;
}

export function toCustomPart(definition: ComponentDefinition, skin: AcceptedSkin): CustomPartDefinition;
```

These are the component's own option types. They are not `OptionDefinition` from `kit/core/src/definition.ts`, because a `rows` option holds objects, which the Part option kinds cannot say. `ComponentOption` is data, so the generator and the checker read the same description.

`toCustomPart` returns `{ name, expand }`. Its `expand(options, context)` does the following, and every failure is a thrown `Error` that `expand` reports at the part's path:

1. Check `context` is a `ComponentContext`.
2. `checkOptions(definition, options)`: no unknown name (the one allowed extra is `priority`, an integer 0 to 100 as in `DEFAULT_LIMITS.priorityRange`), required options present, kinds and limits respected, the `rows` count and each row's fields. Message: `The "stub" piece has no option "colour". Its options are title, code and note.` or `The "stub" option "title" must be 1 to 24 characters, but it has 31. Shorten it.`
3. `definition.build(options, skin, context)`.
4. Copy `priority` to the group when given.

`build` is pure. It reads only its arguments.

### Shared helpers (`text.ts`)

```ts
run(text: string, role: Role, skin: AcceptedSkin): StyledRun           // applies bold and a-z upper case
mark(skin, piece, field): string
repeatTo(unit: string, cells: number): string                         // unit repeated to exactly `cells` code points; pads with spaces if cells is not a multiple
centreIndent(cells: number, columns: number): number                  // max(0, floor((columns - cells) / 2))
cells(text: string): number                                           // Array.from(text).length
line(runs: StyledRun[], indent = 0): TextLinePart
```

`mark` throws if the field is missing. It never happens for an accepted skin.

### Sizes in dots (`sizes.ts`)

```ts
export const BAND_MM = 20;                // longest near-solid band
export const STUB_DOTS = 384;             // 58 mm paper
export const SHORT_ORNAMENT_DOTS = 192;   // 24 mm
export const bandColumns = (c: ComponentContext) => Math.floor((BAND_MM * c.dotsPerMm) / c.cellWidth);
export const stubColumns = (c: ComponentContext) => Math.floor(STUB_DOTS / c.cellWidth);
export const shortColumns = (c: ComponentContext) => Math.floor(SHORT_ORNAMENT_DOTS / c.cellWidth);
```

These are the only fixed sizes. Columns follow from them and from the context.

### The pieces (Requirements 8 to 17)

`G(...)` means a `group` Part with those children.

| Piece | Options | `build` returns | `widerPaper` |
| --- | --- | --- | --- |
| `masthead` | `title` text 1 to 40, `tagline` text 1 to 60 optional | `G(textLine(repeatTo(motif, columns)), title line(s), tagline line(s), textLine(repeatTo(rule, columns)))`. Title and tagline get `indent: centreIndent(...)` when `cells <= columns`, else 0. The title is in `title` Role, the tagline in `body`. | `fills`. The ornament and rule rows fill the width. Height is the same, or less if text that wrapped now fits. |
| `sectionBar` | `title` text 1 to 60 | `G(textLine(title in heading), textLine(repeatTo(rule, columns)))` | `fills`. The rule fills the width. Never taller. |
| `badge` | `text` text 1 to 24, `align` choice left, centre, right (default left) | `G(textLine([open, text in heading, close], indent))`. The indent is 0, `centreIndent`, or `columns - cells`. | `keeps-size`. Same width and height on every paper. |
| `callout` | `text` 1 to 400, `label` 1 to 20 optional | `G(textLine(corner + repeatTo(rule, columns - 2) + corner), label line in heading, textLine(text in body, indent 1), same rule row)` | `fills`. Rules fill the width. The text wraps less. |
| `tickList` | `items` rows 1 to 12 of `text` 1 to 80 and `done` boolean optional | `G(table({ columns: [{ priority: 90, minWidth: 1 }, { priority: 100, minWidth: 1 }], rows }))` where each row is `[[run(todo or done)], [run(text, body)]]` | `fills`. Text wraps over more width. |
| `ornament` | `length` choice short, full (default full) | `G(textLine(repeatTo(motif, 3 * n), indent: centreIndent(3 * n, columns)))`, where `n = floor(cols / 3)` and `cols` is `columns` for `full` and `shortColumns` for `short` | `fills`. `full` fills the width. `short` keeps `SHORT_ORNAMENT_DOTS`. Height is one row. |
| `field` | `label` 1 to 60, `value` 1 to 30 | If `cells(label) + cells(value) + 4 <= columns`: `G(textLine([label body, " ", leader x n, " ", value heading]))` with `n = columns - cells(label) - cells(value) - 2`. Else `G(textLine(label body), textLine(value heading, indent: columns - cells(value) or 0))`. | `fills`. A row that fell back to two lines can fit on one line on wider paper. |
| `stub` | `title` 1 to 24, `code` 1 to 24, `note` 1 to 30 optional | With `s = stubColumns` and `o = floor((columns - s) / 2)`: `G(perforation row, title line, code line, note line, perforation row)`, each with `indent: o + centreIndent(cells, s)`. The perforation row is `repeatTo(perforation, s)` with `indent: o`. | `keeps-size`. 384 dots wide and the same height on every paper, set in the middle. |
| `barChart` | `title` 1 to 40 optional, `items` rows 2 to 8 of `label` 1 to 20 and `value` integer 0 to 1,000,000 | `G(title line, table({ columns: [label, value], rows: [[label], [String(value)]] }), bar x n with indent: columns - bandColumns, textLine(repeatTo(axis, bandColumns), indent: columns - bandColumns))` | `fills`. The table and title use the width. The bars keep at most 20 mm. |
| `dropCap` | `text` 1 to 600 | See below. | `fills`. The text column is wider, so it wraps less. |

Notes on the table:

- A piece whose text may exceed one line (`masthead`, `sectionBar`, `callout`, `field`, `tickList`, `barChart`, `dropCap`) wraps by `layout`. It never cuts text itself.
- For `masthead`, `sectionBar`, `callout`, `ornament` and `badge`, `columns` is the Component_Context's `columns`. The smallest `columns` is 32 (384 dots, body face), which holds every rule and every badge. A badge is at most 24 + 4 = 28 cells.
- In `field`, the fallback keeps every word. On wide paper the one-row form returns, so the height is never greater.
- In `barChart`, `bandColumns` is 13 for the body face (156 dots, under 160) and 17 for the small face (153 dots). `columns - bandColumns` is a valid `indent` (at most 64 for the largest case, 64 columns less 17 is 47). The table has two columns, the value column with priority 100, the label column with priority 90.

#### Drop cap

```ts
const LEADING = /^\s*([\p{P}\p{S}]*)(\p{L})/u;
```

1. Match `LEADING` on `text`. WHEN there is no match, or the punctuation run is longer than 3 code points, return `G(textLine(text in body))`.
2. Otherwise `prefix` is the run, `cap` is the letter, and `rest` is the text after the letter with leading spaces removed.
3. Return `G(table({ columns: [{ priority: 90, minWidth: cells(prefix) + 1 }, { priority: 100, minWidth: 1 }], rows: [[[run(prefix, body), run(cap, title)], [run(rest, body)]]] }))`. When `prefix` is empty, the first cell holds the cap run only.

The table wraps `rest` inside its own column, so the cap column is blank on the later lines. A quotation mark is never in the `title` Role.

#### Generated-suite hooks

`textOf` returns the text options that were given: title, tagline, label, text, value, code, note, the item texts and the item labels. It leaves out the numbers of a bar chart, which are not words to prove. `sample` is one fixed, readable option set for each piece.

### The generated suite (Requirement 7)

```ts
// kit/core/test/components/describeComponent.ts
export const TEST_WIDTHS = [384, 512, 576] as const;
export function profileFor(width: 384 | 512 | 576): PrinterProfile; // 8 dots/mm, cutter 5, bandLimit 255, bodyFont, printHeadWidth 576 for 512, else the width
export function describeComponent(definition: ComponentDefinition, skins: readonly Skin[] = [everydaySkinData, halloweenSkinData]): void;
```

For each skin and each width it runs `defineSkin(skin, [definition])`, so a piece's own marks are checked and a missing or wrong-sized Mark fails the suite. It then builds the piece with `toCustomPart(definition, accepted)` and `contextFor(profile)`, and registers properties over `optionsArbitrary(definition)`:

| Check | Property | What it does |
| --- | --- | --- |
| Valid options never fail | 1 | `expand`, `layout` and `render` all return `ok`, and `layout` has no `unsupported-character` note when the options use only supported characters. |
| Inside the paper | 2 | Every Placed_Item has `x >= placementOffset` and `x + width <= placementOffset + paperWidth`. |
| No words lost | 3 | Compares `readingText(page)` with the cleaned words of `textOf(options)`. |
| Input unchanged | 4 | Deep-freezes the document, options and context, and compares them with clones after `expand` and `layout`. |
| Wider paper | 5, 6 | Lays the same options out at each pair of widths. |
| Same shape in each skin | 9 | Compares row count and row heights between skins. |
| Marks print | 11 | A piece built with no options text still produces no `unsupported-character`. |
| No black slab | 12 | Renders and scans the Bitmap for a 20 mm by 8 dot window with more than 85 per cent ink. |
| Same dots | 13 | Runs `expand`, `layout` and `render` twice and compares with `diffBitmaps`. |
| Priority keeps a piece whole | 14 | Lays out the piece with `priority: 10` beside a `textLine` of priority 50 under a budget of 1 mm, and checks that either no text of the piece remains with a `part-removed` note, or all of it does. |
| Bad options | 15 | One wrong option at a time gives an error naming the piece and the option. |

`describeComponent` is built on `componentFailures(definition, skin, width)`, which runs the same checks with `fc.check` and returns a list of failure messages instead of failing a test. The self-tests of the harness call it on good and broken fake pieces.

`optionsArbitrary` reads `definition.options`. A `text` option is a string of `min` to `max` characters taken from a mix of supported ASCII, the accented and quotation characters, and now and then one unsupported character. A `rows` option makes `min` to `max` rows from its `fields`. The `priority` option is added at random. `ComponentDefinition` with no `widerPaper.says`, or one that is empty, fails a check before any property runs (Requirement 7.8).

`readingText(page)`: sort the `text` items by `y`, then `x`, join their `text`, remove spaces, line breaks and the invisible characters, and set `A` to `Z` to lower case. Each word of `textOf` is cleaned the same way. The words check joins all cleaned words and tests that they appear in order as a subsequence of the Reading_Text. A subsequence is enough because wrapping splits long words, the drop cap sets its letter in another cell, and marks add characters that are not words.

The ink-band scan treats a window as 20 mm wide: `BAND_MM * dotsPerMm` dots by 8 rows, stepped by one dot and one row, and counts ink with a summed-area table so 100 cases stay fast.

### The library (Requirement 18)

```ts
// kit/core/src/components/index.ts
// The first seven are the Safe_Minimum: the apps use them. .kiro/steering/roadmap.md cuts components from ten to seven, last first.
export const COMPONENTS: readonly ComponentDefinition[] = [
  masthead, sectionBar, field, stub, tickList, dropCap, ornament, // safe minimum
  badge, callout, barChart,
];
export function componentParts(skin: AcceptedSkin): readonly CustomPartDefinition[];
export const everydaySkin: AcceptedSkin;
export const halloweenSkin: AcceptedSkin;
```

A piece is cut by deleting its file and its line in `COMPONENTS`, and its `<piece>.test.ts`. The suite, the skin checks and the gallery read `COMPONENTS`, so nothing else changes.

### The gallery (Requirement 19)

`gallery-document.ts` exports `galleryDocument(): ReceiptDocument`, built from `COMPONENTS` and each `sample`: for each definition, a custom part `{ name, ...sample }`, then a `blankLine`, and a `cut` at the end. `render-gallery.ts` follows `render-sample.ts`: for each skin and each of `PROFILE_58MM` and `PROFILE_80MM`, call `contextFor`, `expand`, `layout`, `render`, then `pngDriver` through `getDriver`, and write `gallery-<skin>-<58|80>mm.png`. A failure prints `gallery failed: <step>: <message>` and exits 1.

The root `package.json` gets:

```json
"gallery": "node --import ./kit/core/scripts/register.mjs kit/core/scripts/render-gallery.ts"
```

The golden test renders the same four Bitmaps in memory (the shared function is exported from `gallery-document.ts`) and calls `checkGolden(name, bitmap, GALLERY_GOLDEN_DIR)`.

## Data Models

Plain data throughout: `Skin`, `ComponentDefinition` (data plus two pure functions), `ComponentContext`, `SkinError`. A piece's output is a `group` Part made of standard Parts, so it passes `validate` unchanged. Nothing in the document model changes.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system. Each one below names the requirement it checks.*

### Property 1: A piece never fails on valid options

For all pieces, skins, Test_Widths and options valid under the definition, `expand`, `layout` and `render` each succeed.

**Validates: Requirements 2.2, 7.2**

### Property 2: A piece stays inside the paper

For all pieces, skins, Test_Widths and valid options, every Placed_Item lies between the Placement_Offset and the Placement_Offset plus the paper width, and `render` reports no `item-out-of-bounds`.

**Validates: Requirements 5.4, 7.3**

### Property 3: A piece loses no words

For all pieces, skins, Test_Widths and valid options, the cleaned words of `textOf(options)` appear in order in the Reading_Text, except for a word with an unsupported character when layout reported `unsupported-character`, and except for the whole piece when layout reported `truncated`, `column-dropped` or `part-removed`.

**Validates: Requirements 7.4, 9.3, 11.4, 14.3**

### Property 4: A piece leaves its input unchanged

For all pieces and valid options, with the document, options and context deep-frozen, `expand` and `layout` return a result without throwing and the inputs are deeply equal to clones taken before.

**Validates: Requirements 1.6, 7.5**

### Property 5: Wider paper never makes a piece taller

For all pieces, skins, valid options and two Test_Widths `a <= b`, the total height at `b` is at most the height at `a`, unless layout reported `column-dropped`, `truncated`, `image-scaled`, `qr-scaled` or `qr-unfit` at `a`.

**Validates: Requirements 5.1, 5.3, 8.5**

### Property 6: A piece that keeps its size keeps it

For all pieces with `widerPaper.behaviour` of `keeps-size` (the badge and the stub), skins, valid options and the three Test_Widths, the width and the height of the box around the piece's Placed_Items are equal at every width. For the stub the box width is at most `STUB_DOTS` and, at 512 and 576 dots, the box is centred to within one cell.

**Validates: Requirements 5.2, 10.3, 15.3, 15.4, 15.5**

### Property 7: A masthead widens and does not grow

For all skins, mastheads whose title and tagline each fit on one line at 384 dots, the height at 384, 512 and 576 dots is the same, and the width of the ornament row and the rule row, counted in dots, is `columns * cellWidth` at each width, so it grows with the paper.

**Validates: Requirements 8.3, 8.5**

### Property 8: A skin that changes a column count is refused

For all accepted skins, all pieces with Skin_Fields, and all fields: replacing one Mark with a string of a different number of cells makes `defineSkin` refuse the skin with a Skin_Error naming the skin id, the piece and the field. Removing a Mark, or using a character the faces lack, does the same. Replacing a Mark with a different string of the same cells and printable characters keeps the skin accepted. All Skin_Errors are returned, not only the first.

**Validates: Requirements 4.4, 4.5, 4.6, 4.7**

### Property 9: A skin never changes the shape

For all pieces, valid options and Test_Widths, the same piece laid out in `everyday` and `halloween` has the same number of Rows and the same Row heights.

**Validates: Requirements 3.3, 4.9**

### Property 10: A drop cap sets a letter and never a quotation mark

For all texts, and for all texts made by putting 1 to 3 punctuation characters (including `"`, `'`, `“`, `‘`, `(` and `…`) in front of a text that starts with a letter: the `title`-Role cell of the Page holds exactly the first letter, and the punctuation is in the same first column, before the letter, in the `body` Role. WHEN the text starts with a digit, or has more than three punctuation characters, or no letter, there is no cap cell and the text is printed whole.

**Validates: Requirements 17.3, 17.4**

### Property 11: Marks print

For all accepted skins, pieces and valid options made only of supported characters, layout reports no `unsupported-character` note, and the text of the Page holds no `?` that is not in the options.

**Validates: Requirements 6.1, 6.2, 4.5**

### Property 12: No near-solid band longer than 20 mm

For all pieces, skins, Test_Widths and valid options, no window 20 mm wide and 8 dots tall in the rendered Bitmap has more than 85 per cent ink. Every `bar` Placed_Item of a bar chart is no wider than `bandColumns * cellWidth` dots.

**Validates: Requirements 6.3, 6.4, 16.4**

### Property 13: The same document gives the same dots

For all pieces, skins, Test_Widths and valid options, two runs of `expand`, `layout` and `render` give Bitmaps with no differing dots and Pages that are deeply equal.

**Validates: Requirements 20.2**

### Property 14: A priority keeps or removes a piece whole

For all pieces and valid options with a `priority`, under a length budget that forces a removal, either `layout` reports `part-removed` and no text of the piece is on the Page, or the piece is complete (Property 3 holds).

**Validates: Requirements 2.3**

### Property 15: A bad option gives a clear error

For all pieces and valid options, changing one option to an unknown name, a wrong kind, or a value outside its limits makes `expand` return `ok: false` with an error at the path of the piece whose message names the piece and the option, and nothing is thrown.

**Validates: Requirements 2.5, 2.6**

### Property 16: A context passes through unchanged

For all contexts (including none), a custom part definition receives exactly the context given to `expand` as its second argument, and `undefined` when none is given. Documents with no custom parts give the same result with or without a context.

**Validates: Requirements 1.1, 1.2**

### Property 17: A field fills its row

For all labels and values that fit with at least two leader cells, the field is one Row of exactly `columns` cells whose last cell is the last character of the value; for all others, the label and the value are both on the Page, each on its own Row.

**Validates: Requirements 14.2, 14.3**

### Property 18: The longest value gets the longest bar

For all bar charts, the bars are in the order of the items, the bar of a largest value is the widest, a value of 0 gives a bar of width 0, and a bar's width is proportional to its value within one dot.

**Validates: Requirements 16.2, 16.3**

### Property 19: Each tick matches its flag

For all tick lists, the first cell of item `i` is the `done` Mark when `done` is true, and the `todo` Mark otherwise.

**Validates: Requirements 12.2, 12.3**

## Unit and golden tests

These are example tests, not properties:

- **Expand context**: a definition that returns its context; an `expand` call with four arguments still passes every existing `kit/core/test/expand.test.ts` case. **Validates: Requirements 1.1 to 1.5.**
- **Skins**: `everydaySkin` and `halloweenSkin` are accepted; Halloween has `bold` true in every Role and `upper` true in `title` and `heading`; for every Skin_Field the Halloween Mark differs from the everyday Mark. Both have the same cell counts. **Validates: Requirements 4.2, 4.8.**
- **Refusal message**: a skin with a 3-cell `stub.perforation` returns an error whose message contains `halloween`, `stub`, `perforation`, `3` and `2`. **Validates: Requirement 4.4.**
- **Masthead, stub, drop cap examples**: a masthead of `The Evening Post` is 5 Rows at 384 and 576 dots; a stub is 384 dots wide at 576; the drop cap of `"Once upon a time` has `"` in the first column before a bold `O`. **Validates: Requirements 8.5, 15.3, 17.3.**
- **Options**: each piece names its first bad option. **Validates: Requirement 2.5.**
- **Generated suite catches a bad piece**: a deliberately broken piece (it wraps outside the paper, drops a word, mutates its options, or grows on wide paper) fails the matching check. **Validates: Requirement 7.1 to 7.5.**
- **Source scan**: no file under `kit/core/src/components/` mentions `Math.random`, `Date.now`, `new Date`, `document.`, `window.` or imports from `node:`. **Validates: Requirement 20.3.**
- **Gallery goldens**: the four PNGs. **Validates: Requirement 19.4.**
- **Gallery script**: `pnpm gallery` exits 0 and the four PNGs decode to widths 384 and 576. **Validates: Requirement 19.1 to 19.3.**
- **Library list**: `COMPONENTS` has the ten names in the order of Requirement 18.1, and the package exports the names of Requirement 18.5. **Validates: Requirements 18.1, 18.4, 18.5.**

## Error handling

Nothing in `kit/core/src/components/` throws to a caller of `expand`. A bad option, a missing context or a failed `build` is a thrown `Error` inside a piece, and `expand` turns it into `Custom_Part "<name>" failed to expand: <message>` at the part's path. Each message says what happened, then what to do, and names the piece and the option. `defineSkin` returns Skin_Errors and does not throw. `contextFor` returns the same failure as `validateProfile`. The gallery script prints one line that names the step and exits with 1.

Errors read by a developer may name options and files. Screen text for a visitor is the job of the apps.

## Assumptions and open points

- **Text is not larger.** The standard Parts have no size, so a title is told apart by weight, case and rules. A larger masthead title would need a new Part option in `receipt-document`. This spec does not ask for one.
- **The bar chart prints labels, then bars.** A label beside each bar needs bars of different scale. The legend and the bar run are in the same order.
- **Skin marks are starting values.** The goldens fix them once Tony has looked at the Gallery. A later change to a Mark means a new golden, made with `UPDATE_GOLDEN=1` on purpose.
- **Pieces sit at the top level of a document or in a `group` with no `indent`.** A piece inside an indented group still sees the whole Content_Width, so a rule row is longer than the group's area and `layout` wraps it onto a second row. The context is the paper, not the parent.
- **Small face.** The generated suite and the gallery use the body face only. Both faces are covered for characters by `defineSkin`, and the column maths in `sizes.ts` takes any cell width.
- **Numbers in a table cell.** See Research item 8.
