# Implementation Plan: Receipt Document

## Overview

Build the Receipt Document contract in `kit/core` with TypeScript, Zod v4 and fast-check, following design.md. The order is groundwork first (Limits, Part Definition types, Part Registry, Zod schema builder, Validator core), then one task per standard Part, then the standard registry and cross-Part rules, then the Test_Input_Generator, the Validator properties, the Builder, the Schema_Generator, the Expander and the public entry point.

Code goes in `kit/core/src`, tests in `kit/core/test`. Inside each task the test sub-tasks come before the code they check. A test written first fails until its code lands. A parent task is done only when `pnpm test` at the repo root passes (it runs `tsc` and then `vitest run`). Every task is required, including every test task.

Each property test is named after its design property, for example `test("Property 11: The generator covers every Part and every option", ...)`. It carries the tag comment `// Feature: receipt-document, Property N: <title>` and runs at least 100 iterations (`numRuns: 100` or more). Property 11 samples 500 documents, as the design specifies.

## Tasks

- [x] 1. Add kit/core dependencies
  - Add `zod` (^4) as a dependency of `@tickertape/core` in `kit/core/package.json`
  - Add `fast-check` and `ajv` as devDependencies. `ajv` is only the test-time JSON Schema oracle for Property 9. Use `ajv/dist/2020` because `z.toJSONSchema` emits draft 2020-12 by default.
  - Run `pnpm install` so `pnpm-lock.yaml` is updated, then confirm `pnpm test` still passes with the existing placeholder test
  - _Requirements: 2.2, 2.4, 2.5_

- [x] 2. Limits, Part Definition model and Part Registry
  - [x] 2.1 Write unit tests for Limits resolution in `kit/core/test/limits.test.ts`
    - `DEFAULT_LIMITS` holds the concrete values in design.md (maxParts 2000, maxConsecutiveBlankLines 20, maxNestingDepth 32, maxTextLength 2000, maxImageDimension 4096, maxImageBytes 5_000_000, maxImageWidthMm 200, maxIndent 64, maxQrDataLength 2953, maxTableColumns 16, maxTableCells 4000, maxExpansionDepth 10, priorityRange 0..100)
    - A partial Limits object overrides only the fields it supplies, and no Limits means Default_Limits
    - A supplied numeric field that is zero, negative, fractional, NaN or not a number gives a failure that names that field
    - _Requirements: 9.1, 9.2, 9.3, 9.7_

  - [x] 2.2 Implement `kit/core/src/limits.ts`
    - Export the `Limits` interface, `DEFAULT_LIMITS` and `resolveLimits(partial)`, which returns either resolved Limits or a failure listing the invalid fields as `ValidationError`s at path `["limits", <field>]`
    - Export the shared `ValidationError` and `ValidationResult` types from `kit/core/src/result.ts`
    - _Requirements: 9.1, 9.2, 9.3, 9.7_

  - [x] 2.3 Write unit tests for the Part Registry in `kit/core/test/registry.test.ts`
    - Use small test-local Part Definitions
    - `buildRegistry` throws on two definitions with the same name
    - `names` and `get` return the registered definitions
    - A definition with `allowsPriorityAndVariants: true` gets the implicit `priority` and `variants` options merged in. A definition with `allowsPriorityAndVariants: false` gets neither.
    - _Requirements: 2.1, 7.1, 7.2, 19.1_

  - [x] 2.4 Implement `kit/core/src/definition.ts` and `kit/core/src/registry.ts`
    - `definition.ts`: the `OptionKind` union, `OptionDefinition` and `PartDefinition` from design.md, and the shared `indentOption` (non-negative integer in Character_Cells, default 0)
    - `registry.ts`: `PartRegistry` and `buildRegistry`. The implicit `priority`/`variants` options are merged here and nowhere else.
    - _Requirements: 2.1, 2.6, 7.1, 7.2, 17.1_

- [x] 3. Zod schema builder driven by the registry
  - [x] 3.1 Write unit tests for the generated schemas in `kit/core/test/schema.test.ts`
    - Build schemas from a test-local registry that has one Part per OptionKind, including a container Part with `children`
    - Strict objects: an undeclared option is rejected, a missing required option is rejected, and an option set to `null` or `undefined` is rejected
    - An absent optional option stays absent in the parsed output, and declared defaults are not written into it
    - Numbers: finite negative values are accepted where `allowNegative` is set. NaN, Infinity and values outside `min`/`max` are rejected. `integer` is enforced.
    - Styled_Text: a plain string, an empty list, a run with empty `text`, a run with extra keys or a non-boolean `bold`, and a total code-point count over `maxTextLength` are all rejected. Runs keep their input order.
    - Priority: a non-integer or out-of-`priorityRange` value is rejected. A Variant with a different Part name, or one that breaks the same rules as a top-level Part, is rejected.
    - Container children follow the same rules as top-level Parts. A container whose definition sets `requiresNonEmptyChildren` rejects an empty children list.
    - The root schema requires `version` and an ordered `parts` list
    - _Requirements: 1.1, 1.2, 1.3, 1.5, 3.2, 3.3, 3.4, 4.1, 4.2, 4.5, 5.1, 5.2, 5.3, 7.3, 7.4, 7.5, 10.2, 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_

  - [x] 3.2 Implement `kit/core/src/schema/options.ts`
    - One Zod builder per `OptionKind` (string, number, boolean, enum, styledText, imageData, children, listItems, tableColumns, tableRows), threading Limits values into each builder
    - The switch on `OptionKind` ends in an exhaustive `never` check
    - Attach each option's `description` and `default` with `.describe()` / `.meta({ default })`, without applying the default to parsed values
    - Optional options use `.optional()` and never `.nullable()`
    - _Requirements: 2.1, 2.2, 2.7, 4.1, 4.2, 4.5, 5.1, 5.2, 15.1, 15.3, 15.4, 15.5_

  - [x] 3.3 Implement `kit/core/src/schema/parts.ts` and `kit/core/src/version.ts`
    - `version.ts`: the current version identifier and the list of supported versions
    - `buildSchemas(registry, limits)`: a `z.strictObject` per Part with the implicit `priority`/`variants`, a general Part union that excludes `listItem`, a listItem-only schema used by the `listItems` kind, recursion through `z.lazy()`, and the root `ReceiptDocument` schema
    - Cache the result per registry and Limits combination
    - _Requirements: 1.1, 1.3, 1.5, 2.2, 7.3, 7.4, 7.5, 10.3, 14.5, 14.6_

- [x] 4. Validator core
  - [x] 4.1 Write unit tests for `validate` in `kit/core/test/validate.test.ts`
    - Use a test-local registry, including a container Part
    - `null`, `undefined`, numbers, strings and arrays give a failure at path `[]`
    - An unsupported `version` gives an error at `["version"]` whose message lists the supported versions
    - Error paths: an unknown Part name gives the Part's path. An undeclared option gives the option's path. A wrong type or out-of-range value gives the value's path. A missing required option gives the Part's path. Paths use object keys and array indexes from the root.
    - An unknown Part name or option name within edit distance 2 of a declared name gets that name as `suggestion`. A name further away gets no suggestion.
    - An unknown Part name gets a message saying Custom_Parts must be expanded first
    - A document with more than 100 problems returns exactly 100 errors
    - Throwing getters, circular references and nesting deeper than the Limits return a `ValidationResult` without throwing
    - Part count includes nested Parts and Variants, and the error is at the first Part beyond `maxParts`
    - Nesting beyond `maxNestingDepth` gives an error at the deepest allowed container, with no errors from below it
    - Limits overrides apply, and invalid Limits give a failure naming the field
    - Valid output contains no `null` or `undefined` at any depth
    - _Requirements: 1.4, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 4.1, 4.2, 4.4, 7.6, 8.8, 9.1, 9.2, 9.4, 9.6, 9.7_

  - [x] 4.2 Implement `kit/core/src/validate/suggest.ts`
    - Levenshtein edit distance, plus `closestName(name, candidates, maxDistance = 2)`
    - _Requirements: 3.6_

  - [x] 4.3 Implement `kit/core/src/validate/structure.ts`
    - A walk over the parsed tree with an explicit depth counter and a `WeakSet` of visited objects
    - Reports the total Part count including nested Parts and Variants (9.4), and nesting depth with early stop (9.6)
    - Treats a revisited object as exceeding the nesting depth
    - _Requirements: 3.8, 7.6, 9.4, 9.6_

  - [x] 4.4 Implement `kit/core/src/validate/index.ts`
    - Follow the `validate(input, registry, limits?)` pipeline in design.md: resolve Limits, check the version, run `safeParse`, map issues to `ValidationError`s (a missing required option maps to the Part's path), add suggestions, run the structural walk, cap at 100 errors
    - Wrap the whole body in `try/catch` so any exception becomes a failure at path `[]`
    - _Requirements: 1.4, 2.2, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 8.8, 9.1, 9.2, 10.5_

- [x] 5. Checkpoint: groundwork
  - Run `pnpm test` at the repo root. All tests must pass. If something is unclear, or a test cannot be made to pass without weakening it or changing the approved requirements or design, stop and state why.

- [x] 6. textLine Part
  - [x] 6.1 Write unit tests in `kit/core/test/parts/textLine.test.ts`
    - Validate with a registry holding only `textLineDefinition`
    - `text` is required Styled_Text, and a plain string is rejected at the `text` path
    - `indent` is accepted from 0 up to `maxIndent` and rejected outside that range or when fractional
    - `priority` and `variants` are accepted, and a Variant must be a textLine
    - _Requirements: 7.1, 7.2, 14.2, 15.2, 17.1, 17.2_
  - [x] 6.2 Implement `kit/core/src/parts/textLine.ts`
    - Declare `textLineDefinition` with a description, required `text` (styledText) and `indentOption`
    - _Requirements: 2.1, 14.2, 17.1_

- [x] 7. blankLine Part
  - [x] 7.1 Write unit tests in `kit/core/test/parts/blankLine.test.ts`
    - `{ name: "blankLine" }` is accepted, with optional `priority` and `variants`
    - `indent` and any other option are rejected at that option's path
    - _Requirements: 7.1, 7.2, 17.3_
  - [x] 7.2 Implement `kit/core/src/parts/blankLine.ts`
    - Declare `blankLineDefinition` with no content options and no indent
    - _Requirements: 2.1, 17.3_

- [x] 8. bar Part
  - [x] 8.1 Write unit tests in `kit/core/test/parts/bar.test.ts`
    - A negative finite `value` is accepted
    - NaN and ±Infinity are rejected at the `value` path
    - Values just outside the declared range are rejected, and the range bounds themselves are accepted
    - `indent` is accepted
    - _Requirements: 5.1, 5.2, 5.3, 17.1, 17.2_
  - [x] 8.2 Implement `kit/core/src/parts/bar.ts`
    - Declare `barDefinition` with a required numeric `value` (`allowNegative: true`, `min`/`max` set) and `indentOption`
    - Take the bar range from design.md. If design.md still names no concrete range, stop and say so (see Notes).
    - _Requirements: 2.1, 5.1, 5.3, 17.1_

- [x] 9. image Part
  - [x] 9.1 Write unit tests in `kit/core/test/parts/image.test.ts`
    - Valid base64 `data` whose decoded length equals `byteSize` is accepted
    - Each of these gives an error at the image Part's path: invalid base64, a decoded length that differs from `byteSize`, `width`/`height` over `maxImageDimension`, `byteSize` over `maxImageBytes`
    - The image definition has no URL or file-reference option
    - `alignment` accepts `left`/`center`/`right` (default `left`) and nothing else
    - `fill` is boolean (default false)
    - `widthMm` rejects zero, negatives, non-finite values and values over `maxImageWidthMm` at the `widthMm` path
    - `fill: true` together with `widthMm` is accepted
    - The definition description says `fill` takes precedence over `widthMm`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 6.11, 6.12, 17.1_
  - [x] 9.2 Implement `kit/core/src/parts/image.ts`
    - Declare `imageDefinition` with required `image` (imageData), optional `alignment`, `fill`, `widthMm`, and `indentOption`
    - The imageData schema from 3.2 must decode strictly, rejecting non-base64 input instead of relying on lenient `Buffer` decoding. Adjust `kit/core/src/schema/options.ts` if the 9.1 tests show it does not.
    - _Requirements: 2.1, 6.1, 6.2, 6.3, 6.6, 6.7, 6.8, 6.9, 6.12, 17.1_

- [x] 10. group Part
  - [x] 10.1 Write unit tests in `kit/core/test/parts/group.test.ts`
    - Use a registry of `groupDefinition` plus a test-local leaf Part
    - `children` holds child Parts that follow top-level rules
    - An empty `children` list gives an error at the group's path
    - Nested groups validate, and an invalid grandchild is reported at its full path
    - `indent` is accepted
    - _Requirements: 1.5, 10.2, 10.3, 17.1_
  - [x] 10.2 Implement `kit/core/src/parts/group.ts`
    - Declare `groupDefinition` with `isContainer: true`, `requiresNonEmptyChildren: true`, required `children`, and `indentOption`
    - _Requirements: 2.1, 1.5, 10.2, 17.1_

- [x] 11. listItem Part
  - [x] 11.1 Write unit tests in `kit/core/test/parts/listItem.test.ts`
    - Use a registry of `listItemDefinition` plus a test-local holder Part with a `listItems` option and a test-local leaf Part
    - `text` is required Styled_Text, and a listItem with no `text` gives an error at the item's path
    - Optional `children` holds child Parts
    - `indent` is rejected at its path
    - _Requirements: 10.1, 14.3, 17.3_
  - [x] 11.2 Implement `kit/core/src/parts/listItem.ts`
    - Declare `listItemDefinition` with `isContainer: true`, required `text`, optional `children`, and no indent
    - _Requirements: 2.1, 14.3, 17.3_

- [x] 12. list Part
  - [x] 12.1 Write unit tests in `kit/core/test/parts/list.test.ts`
    - Use a registry of `listDefinition`, `listItemDefinition` and a test-local leaf Part
    - `items` needs at least one listItem
    - A non-listItem in `items` gives an error at that Part's path
    - A listItem at the top level or in a listItem's `children` gives an error at its path
    - `markerStyle` accepts `numbered`/`bullet` (default `bullet`) and rejects other values at its path
    - `indent` is accepted
    - _Requirements: 14.4, 14.5, 14.6, 14.7, 14.8, 17.1_
  - [x] 12.2 Implement `kit/core/src/parts/list.ts`
    - Declare `listDefinition` with required `items` (listItems kind), optional `markerStyle`, and `indentOption`
    - _Requirements: 2.1, 14.4, 14.7, 17.1_

- [ ] 13. table Part
  - [ ] 13.1 Write unit tests in `kit/core/test/parts/table.test.ts`
    - `columns` is required and non-empty
    - A column `priority` outside `priorityRange` or fractional gives an error at its path
    - A column `minWidth` that is not a positive integer or exceeds `maxTextLength` gives an error at its path
    - Columns beyond `maxTableColumns` give an error at the path of the first extra column (index `maxTableColumns`)
    - `rows` is required. `headerRows` and `footerRows` are optional. Each gives an error at its own path when it is an empty list.
    - A row with no cells gives an error at the row's path
    - Rows with more or fewer cells than there are columns are accepted
    - A cell of a single space is accepted
    - Cells must be Styled_Text
    - `indent` is accepted
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 16.7, 16.8, 16.9, 16.10, 16.11, 16.12, 17.1_
  - [ ] 13.2 Implement `kit/core/src/parts/table.ts`
    - Declare `tableDefinition` (not a container) with `columns` (tableColumns kind), `rows`, `headerRows` and `footerRows` (tableRows kind), and `indentOption`
    - Declare the column `priority`/`minWidth` defaults on this definition. Take the values from design.md. If design.md still names none, stop and say so (see Notes).
    - Report a column-count error at the first extra column's index, not at the array path. Adjust `kit/core/src/schema/options.ts` if needed.
    - _Requirements: 2.1, 16.1, 16.2, 16.5, 16.6, 16.7, 16.9, 17.1_

- [ ] 14. qrCode Part
  - [ ] 14.1 Write unit tests in `kit/core/test/parts/qrCode.test.ts`
    - `data` is required
    - An empty string gives an error at the `data` path
    - A string whose UTF-8 byte length exceeds `maxQrDataLength` gives an error at the `data` path. Include a multi-byte case where the code-point count is under the limit but the byte count is over it.
    - Only `data`, `indent`, `priority` and `variants` are accepted
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 17.1_
  - [ ] 14.2 Implement `kit/core/src/parts/qrCode.ts`
    - Declare `qrCodeDefinition` with required non-empty `data`, limited by UTF-8 byte length, and `indentOption`
    - _Requirements: 2.1, 18.1, 18.2, 18.3, 18.4, 17.1_

- [ ] 15. cut Part
  - [ ] 15.1 Write unit tests in `kit/core/test/parts/cut.test.ts`
    - `{ name: "cut" }` is accepted
    - `priority`, `variants`, `indent` or any other key gives an error at that option's path
    - _Requirements: 17.3, 19.1, 19.2_
  - [ ] 15.2 Implement `kit/core/src/parts/cut.ts`
    - Declare `cutDefinition` with no options and `allowsPriorityAndVariants: false`
    - _Requirements: 2.1, 19.1_

- [ ] 16. Standard registry, derived types and cross-Part rules
  - [ ] 16.1 Write unit tests for the standard registry in `kit/core/test/standard-registry.test.ts`
    - `standardRegistry.names` is exactly the ten names in Requirement 14.1
    - Every definition except `cut` carries `priority` and `variants`
    - A listItem outside a list is rejected through the standard registry
    - An unregistered (Custom_Part) name is rejected at the top level and inside a group, a listItem's `children` and a Variant
    - Every Part rule applies inside groups, list items and Variants
    - Adding a test-local definition to the standard definitions makes `validate` accept it with no other edits
    - _Requirements: 2.6, 7.1, 7.2, 8.8, 10.3, 10.4, 14.1, 14.6_
  - [ ] 16.2 Write type-level tests in `kit/core/test/types.test.ts`
    - Use vitest `expectTypeOf`. `tsc` checks them as part of `pnpm test`.
    - The derived `TextLinePart`, `TablePart`, `CutPart` and `ReceiptDocument` types have the option names and types from design.md
    - `cut` has no `priority`, and optional options are not `| undefined` under `exactOptionalPropertyTypes`
    - _Requirements: 2.3_
  - [ ] 16.3 Write unit tests for cross-Part rules in `kit/core/test/structure-rules.test.ts`
    - Use the standard registry
    - Exactly `maxConsecutiveBlankLines` consecutive blank lines are accepted. One more gives an error at the first line beyond the limit. A blank line here is a `blankLine` Part or a `textLine` whose runs contain only whitespace.
    - The total cells across header, body and footer rows of one table over `maxTableCells` gives an error at the first cell beyond the limit
    - `cut` Parts count toward `maxParts`
    - _Requirements: 9.5, 16.13, 19.3_
  - [ ] 16.4 Implement `kit/core/src/parts/index.ts` and `kit/core/src/types.ts`
    - `parts/index.ts`: `standardPartDefinitions` (all ten, each declared `as const satisfies PartDefinition`) and `standardRegistry = buildRegistry(standardPartDefinitions)`
    - `types.ts`: Part and `ReceiptDocument` types derived with `z.infer` from the schemas built from the standard definitions, with no hand-written Part interfaces
    - _Requirements: 2.3, 2.6, 14.1_
  - [ ] 16.5 Add the blank-line run and table cell-count rules to `kit/core/src/validate/structure.ts`
    - Extend the structural walk from 4.3. Blank-line runs are counted within each sibling list.
    - _Requirements: 9.5, 16.13, 19.3_

- [ ] 17. Test_Input_Generator
  - [ ] 17.1 Write the Property 11 test in `kit/core/test/properties/generator-coverage.test.ts`
    - **Property 11: The generator covers every Part and every option**
    - Sample 500 documents from `allPartsDocumentArbitrary`
    - Iterate over `standardRegistry.definitions` and each definition's `options`, never a hard-coded list, so that adding a Part or option without generator support fails this test
    - Also assert that the sample contains each optional option both present and absent, table `headerRows` and `footerRows`, Styled_Runs with `bold: true` and with `bold: false`, and `qrCode` and `cut` Parts
    - **Validates: Requirements 2.8, 13.11**
  - [ ] 17.2 Implement `kit/core/test/support/arbitraries.ts`
    - Implement `partArbitrary`, `receiptDocumentArbitrary` and `allPartsDocumentArbitrary` as in design.md, driven only by Part Definition metadata
    - The switch on `OptionKind` ends in an exhaustive `never` check
    - Optional options are generated both present and absent, and absent keys are dropped rather than set to `undefined`
    - Generated documents stay within Limits by construction: Part count, nesting depth, blank-line runs, table column and cell counts, and image byte sizes consistent with `data`
    - Place this file under `test/support` so `fast-check` stays a devDependency. Vitest does not collect it because it is not a `*.test.ts` file.
    - _Requirements: 2.5, 2.6, 2.8_

- [ ] 18. Checkpoint: Parts and generator
  - Run `pnpm test` at the repo root. All tests must pass. If something is unclear, or a test cannot be made to pass without weakening it or changing the approved requirements or design, stop and state why.

- [ ] 19. Validator correctness properties
  - [ ] 19.1 Write the Property 1 test in `kit/core/test/properties/round-trip.test.ts`
    - **Property 1: Serialization round-trip**
    - **Validates: Requirements 1.2, 13.1**
  - [ ] 19.2 Write the Property 2 test in `kit/core/test/properties/idempotence.test.ts`
    - **Property 2: Validation is idempotent**
    - **Validates: Requirements 13.2**
  - [ ] 19.3 Write the Property 3 test in `kit/core/test/properties/no-throw.test.ts`
    - **Property 3: Validator never throws**
    - Inputs: generator documents, `fc.anything()`, objects with circular references, objects with throwing getters, and nesting deeper than `maxNestingDepth`
    - **Validates: Requirements 3.7, 3.8, 13.3**
  - [ ] 19.4 Write the Property 4 test in `kit/core/test/properties/error-paths.test.ts`
    - **Property 4: Every error has a resolvable path and a message**
    - Inputs: `fc.anything()` and mutated generator documents
    - **Validates: Requirements 3.9, 13.4**
  - [ ] 19.5 Write the Property 6 test in `kit/core/test/properties/no-null.test.ts`
    - **Property 6: Valid documents contain no null or undefined**
    - **Validates: Requirements 4.4, 13.6**
  - [ ] 19.6 Write the Property 7 test in `kit/core/test/properties/mutation.test.ts`
    - **Property 7: Mutating a valid document to break one rule always fails validation**
    - Mutation kinds: unknown Part name, undeclared option, and wrong-type or out-of-range value, each applied at a random depth
    - **Validates: Requirements 3.1, 3.2, 3.3, 10.5, 13.7**
  - [ ] 19.7 Write the Property 10 test in `kit/core/test/properties/suggestion.test.ts`
    - **Property 10: Near-miss Part names get a close suggestion**
    - **Validates: Requirements 3.6, 13.10**

- [ ] 20. Builder
  - [ ] 20.1 Write unit tests in `kit/core/test/builder.test.ts`
    - The Builder has one function per name in `standardRegistry.names`
    - `document(...)` sets the current version
    - Invalid arguments give `{ ok: false }`
    - Container Parts accept Builder-built children
    - Optional options passed as `undefined` are omitted
    - A plain string where Styled_Text is expected, including table cells and listItem `text`, becomes `[{ text, bold: false }]`
    - Limits given to the Builder apply
    - `expectTypeOf` checks that the option names and types of `textLine` and `table` match the derived types
    - _Requirements: 4.3, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7_
  - [ ] 20.2 Write the Property 5 test in `kit/core/test/properties/builder-valid.test.ts`
    - **Property 5: Builder output from generated inputs is always valid**
    - **Validates: Requirements 11.5, 13.5**
  - [ ] 20.3 Write the Property 13 test in `kit/core/test/properties/styled-shorthand.test.ts`
    - **Property 13: Plain-string Styled_Text shorthand equals a single unbolded run**
    - **Validates: Requirements 11.7, 13.13**
  - [ ] 20.4 Write the Property 12 test in `kit/core/test/properties/all-parts.test.ts`
    - **Property 12: Core properties hold for documents containing every Part**
    - For each name in `standardRegistry.names` (including `table`, `qrCode` and `cut`), run the round-trip, idempotence, no-throw and Builder-validity checks on generated documents filtered to contain that Part
    - **Validates: Requirements 13.12**
  - [ ] 20.5 Implement `kit/core/src/builder.ts`
    - Generate one function per registry Part (not one hand-written function per Part), plus `document(parts, options?)`. It accepts only successful `PartBuildResult`s and routes the tree through `validate`.
    - Normalize plain strings to Styled_Text before `safeParse`, and strip `undefined` optional keys
    - _Requirements: 4.3, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7_

- [ ] 21. Schema_Generator
  - [ ] 21.1 Write unit tests in `kit/core/test/json-schema.test.ts`
    - The output survives `JSON.parse(JSON.stringify(...))`
    - Every registered Part and option appears with its description and default
    - Nested Parts, Variants and Priority are described, using `$ref` for recursion
    - No Custom_Part name appears
    - A non-default Limits object changes the matching `maxLength`/`maximum`/`maxItems`
    - A test-local definition added to the standard definitions appears in the output with no other edits
    - _Requirements: 2.4, 2.6, 2.7, 12.1, 12.2, 12.3, 12.4, 12.5_
  - [ ] 21.2 Write the Property 9 test in `kit/core/test/properties/json-schema-accepts.test.ts`
    - **Property 9: The generated JSON Schema accepts every valid document**
    - Use `ajv/dist/2020` as the oracle
    - **Validates: Requirements 12.1, 13.9**
  - [ ] 21.3 Implement `kit/core/src/json-schema.ts`
    - `generateJsonSchema(registry, limits?)` calls `z.toJSONSchema(rootSchema, { cycles: "ref" })` on the schema from `buildSchemas`
    - _Requirements: 2.4, 2.7, 12.1, 12.2, 12.3, 12.4, 12.5_

- [ ] 22. Expander
  - [ ] 22.1 Write unit tests in `kit/core/test/expand.test.ts`
    - A Custom_Part at the top level, inside a group, inside a listItem and inside a Variant is replaced by its standard Parts
    - The output contains only registry Parts
    - A definition returning invalid Parts gives an error at the Custom_Part's path
    - Nested Custom_Parts expand until none remain
    - Exceeding `maxExpansionDepth` or `maxParts` gives an error at the offending Custom_Part's path
    - A throwing definition gives an error at its path, and other Custom_Parts still expand
    - The expanded document passes `validate` with no Custom_Part definitions
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.9_
  - [ ] 22.2 Write the Property 8 test in `kit/core/test/properties/expansion.test.ts`
    - **Property 8: Expansion of well-behaved Custom Parts is always accepted**
    - **Validates: Requirements 8.2, 8.3, 13.8**
  - [ ] 22.3 Implement `kit/core/src/expand.ts`
    - `expand(document, customParts, registry, limits?)` as in design.md: a `try/catch` per Custom_Part, depth and Part-count tracking, then a final `validate`
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.9_

- [ ] 23. Public entry point
  - [ ] 23.1 Write unit tests in `kit/core/test/index.test.ts`
    - The package entry exports `validate`, the Builder, `generateJsonSchema`, `expand`, `standardRegistry`, `standardPartDefinitions`, `DEFAULT_LIMITS` and the derived types
    - A document built with the Builder and expanded with app Custom_Parts validates through the public API without the app's definitions
    - _Requirements: 8.9, 11.1_
  - [ ] 23.2 Implement `kit/core/src/index.ts`
    - Re-export the public API from the modules above
    - _Requirements: 8.9, 11.1_

- [ ] 24. Final checkpoint
  - Run `pnpm test` at the repo root. All tests must pass. If something is unclear, or a test cannot be made to pass without weakening it or changing the approved requirements or design, stop and state why.

## Notes

- Every task is required. No task is optional.
- Tests come before the code they check. Most test sub-tasks precede their implementation sub-task in the same parent task. The Validator property tests (task 19) come after the Validator because they need all ten standard Parts and the Test_Input_Generator, which in turn need the Validator. They still check the Validator, so a failing property is fixed in the Validator or a Part Definition, never by weakening the test.
- Per-Part unit tests use a registry built from the Part under test plus test-local stubs, so the ten Part tasks do not depend on each other. The exception is list, which imports `listItemDefinition`.
- Open points in design.md to settle before tasks 8 and 13 run:
  - The bar value range. Requirement 5.3 refers to a range "declared in the bar Part_Definition", but design.md names no bounds.
  - The Table_Column `priority` and `minWidth` defaults. Requirement 16.2 requires defaults, but design.md names no values.
- Interpretation used in 2.1 and 2.2: "positive integer" in Requirement 9.7 applies to the numeric Limits fields. `priorityRange` (default min 0) is checked as integers with `0 <= min <= max`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.3"] },
    { "id": 2, "tasks": ["2.2", "2.4"] },
    { "id": 3, "tasks": ["3.1"] },
    { "id": 4, "tasks": ["3.2"] },
    { "id": 5, "tasks": ["3.3"] },
    { "id": 6, "tasks": ["4.1"] },
    { "id": 7, "tasks": ["4.2", "4.3"] },
    { "id": 8, "tasks": ["4.4"] },
    { "id": 9, "tasks": ["5"] },
    { "id": 10, "tasks": ["6.1", "7.1", "8.1", "9.1", "10.1", "11.1", "12.1", "13.1", "14.1", "15.1"] },
    { "id": 11, "tasks": ["6.2", "7.2", "8.2", "9.2", "10.2", "11.2", "14.2", "15.2"] },
    { "id": 12, "tasks": ["12.2", "13.2"] },
    { "id": 13, "tasks": ["16.1", "16.2", "16.3"] },
    { "id": 14, "tasks": ["16.4", "16.5"] },
    { "id": 15, "tasks": ["17.1"] },
    { "id": 16, "tasks": ["17.2"] },
    { "id": 17, "tasks": ["18"] },
    { "id": 18, "tasks": ["19.1", "19.2", "19.3", "19.4", "19.5", "19.6", "19.7"] },
    { "id": 19, "tasks": ["20.1", "20.2", "20.3", "20.4", "21.1", "21.2", "22.1", "22.2"] },
    { "id": 20, "tasks": ["20.5", "21.3", "22.3"] },
    { "id": 21, "tasks": ["23.1"] },
    { "id": 22, "tasks": ["23.2"] },
    { "id": 23, "tasks": ["24"] }
  ]
}
```
