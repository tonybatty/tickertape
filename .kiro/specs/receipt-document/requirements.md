# Requirements Document

## Introduction

The Receipt Document is the single contract used across tickertape to describe a receipt. A receipt is a versioned document made of an ordered list of named parts, each with its own options. Each part is defined once in a Part Definition, and the Validator, TypeScript types, JSON Schema and property-based test inputs are all derived from those definitions.

This feature covers the document model, validation, the builder, the JSON Schema output, configurable limits, and custom part expansion. Layout and printing are out of scope. The code lives in `kit/core`.

This spec also defines the standard Part names and options that the `receipt-layout` spec consumes, because that spec takes Part names from the Part_Registry. Terms such as Table, Table_Column and Styled_Run match the `receipt-layout` glossary.

Follow-ups for `receipt-layout`, outside the scope of this spec:

- Layout has no handling yet for QR_Code and Cut Parts.
- The `receipt-layout` glossary gives Table_Column a width setting. This spec leaves that setting out, so Table_Column carries only a Priority and a minimum width.
- Cut Parts carry no Priority, so the layout Length_Budget rules need a rule for Parts without a Priority.

## Glossary

- **Receipt_Document**: A versioned JSON-serializable document containing a version identifier and an ordered list of Parts.
- **Part**: A named element of a Receipt_Document (for example a text line, bar, image, list or group) with its own options.
- **Container_Part**: A Part that holds child Parts (for example a group or list item), so Parts can be nested.
- **Part_Definition**: The single declaration of a Part, covering its name, options, limits, defaults and short description.
- **Part_Registry**: The collection of all standard Part_Definitions in the kit.
- **Validator**: The component that checks an unknown value against the Part_Registry and Limits and returns a Validation_Result.
- **Validation_Result**: Either a success carrying a Receipt_Document, or a failure carrying a list of Validation_Errors.
- **Validation_Error**: A record containing a Path, a message and, where applicable, a suggested name.
- **Path**: The location of a problem inside a document, expressed as a sequence of keys and array indexes from the document root.
- **Builder**: The code API that developers use to construct Receipt_Documents.
- **Schema_Generator**: The component that emits a JSON Schema describing the Receipt_Document for agents.
- **Test_Input_Generator**: The component that produces property-based test inputs (arbitrary values) for Receipt_Documents.
- **Limits**: A configurable set of maximums that bound document size and shape.
- **Default_Limits**: The Limits values used when none are supplied: 2000 Parts maximum and 20 consecutive blank lines maximum, plus the other defaults named in Requirement 9.3.
- **Priority**: An integer option on any Part except Cut, and on each Table_Column, that a later layout stage uses to decide what to drop under a length budget.
- **Variants**: An ordered list of shorter alternative versions of a Part, each itself a valid Part of the same kind.
- **Custom_Part**: A Part defined by an application that is not in the Part_Registry.
- **Expander**: The component that replaces Custom_Parts with standard Parts from the Part_Registry.
- **Image_Data**: Image content embedded in the document as encoded data, with declared width, height and byte size.
- **Station**: The printer station that consumes finished Receipt_Documents.
- **Character_Cell**: One fixed-width text position of the printer Font, used as the unit for Indent and Table_Column minimum width. The width of a Character_Cell in dots comes from the Printer_Profile in the `receipt-layout` spec.
- **Styled_Run**: A span of text within one Text_Bearing_Part that carries its own style, represented as an object with exactly a `text` string and a `bold` boolean.
- **Styled_Text**: An ordered, non-empty list of Styled_Runs. Every text option and every Table cell holds Styled_Text.
- **Text_Bearing_Part**: A Part whose content includes Styled_Text: textLine, listItem and table (through its cells).
- **Table**: A Part that arranges cells in Table_Rows and Table_Columns. A Table is not a Container_Part, and its cells are Styled_Text, not Parts.
- **Table_Column**: One column of a Table, with a Priority and a minimum width in Character_Cells.
- **Table_Row**: An ordered list of cells in a Table. A Table has optional header rows, body rows and optional footer rows.
- **Indent**: An option giving the number of Character_Cells by which a Part's content is shifted right.
- **Alignment**: The horizontal placement option of an image Part, one of `left`, `center` or `right`.
- **Marker_Style**: The list option that selects the item marker, one of `numbered` or `bullet`.
- **QR_Code**: A Part that carries a data string to be encoded as a QR code.
- **Cut**: A Part that marks the point where the paper is cut.

## Requirements

### Requirement 1: Receipt document structure

**User Story:** As a developer, I want a receipt described as a versioned document of named parts, so that every tickertape component shares one contract.

#### Acceptance Criteria

1. THE Receipt_Document SHALL contain a version identifier and an ordered list of Parts.
2. THE Receipt_Document SHALL be representable as plain JSON values.
3. THE Part SHALL contain a name that identifies its Part_Definition and an options set defined by that Part_Definition.
4. WHEN the Validator receives a document whose version identifier is not supported, THE Validator SHALL return a Validation_Error at the Path of the version field that lists the supported versions.
5. THE Container_Part SHALL contain an ordered list of child Parts that follow the same rules as top-level Parts.

### Requirement 2: Single source of truth for part definitions

**User Story:** As a maintainer, I want each part defined once, so that the validator, types, JSON Schema and test inputs cannot drift apart.

#### Acceptance Criteria

1. THE Part_Definition SHALL declare the Part name, each option with its type, limits and default value, and a short description.
2. THE Validator SHALL be derived from the Part_Registry without a separately maintained validation rule set.
3. THE TypeScript types for Parts and Receipt_Documents SHALL be derived from the Part_Registry without separately maintained type declarations.
4. THE Schema_Generator SHALL derive the JSON Schema from the Part_Registry without a separately maintained schema file.
5. THE Test_Input_Generator SHALL derive property-based test inputs from the Part_Registry without separately maintained generators per Part.
6. WHEN a Part_Definition is added to the Part_Registry, THE Validator, types, Schema_Generator and Test_Input_Generator SHALL all reflect the new Part with no further edits.
7. THE Schema_Generator SHALL include each Part_Definition description and option default in the JSON Schema.
8. THE Test_Input_Generator SHALL produce every Part in the Part_Registry and every option declared by each Part_Definition, including Table header rows and footer rows, Styled_Runs with each `bold` value, and each optional option both present and absent.

### Requirement 3: Strict validation

**User Story:** As a developer or agent author, I want invalid documents rejected, so that bad data never reaches layout or printing.

#### Acceptance Criteria

1. WHEN a document contains a Part name that is not in the Part_Registry, THE Validator SHALL return a Validation_Error at the Path of that Part.
2. WHEN a Part contains an option that its Part_Definition does not declare, THE Validator SHALL return a Validation_Error at the Path of that option.
3. WHEN an option value has the wrong type or falls outside the limits in its Part_Definition, THE Validator SHALL return a Validation_Error at the Path of that value.
4. WHEN a required option is missing, THE Validator SHALL return a Validation_Error at the Path of the Part that lacks the option.
5. WHEN a document contains several problems, THE Validator SHALL return a Validation_Error for each problem found, up to a maximum of 100 Validation_Errors.
6. WHEN a Part name or option name is not valid and a declared name has an edit distance of 2 or less from it, THE Validator SHALL include the closest declared name as a suggestion in the Validation_Error.
7. WHEN the Validator receives a value that is not an object, such as null, undefined, a number, a string or an array, THE Validator SHALL return a failure Validation_Result.
8. THE Validator SHALL return a Validation_Result for every input value without throwing an exception, including values with circular references, getters that throw, and nesting deeper than the Limits allow.
9. THE Validation_Error Path SHALL identify the location using object keys and array indexes from the document root.

### Requirement 4: Optional fields and absent values

**User Story:** As a developer, I want absent optional fields left out, so that null or undefined is never printed.

#### Acceptance Criteria

1. WHEN an optional option is not provided, THE Validator SHALL leave that option out of the validated Receipt_Document.
2. WHEN an option is provided with the value null or undefined, THE Validator SHALL return a Validation_Error at the Path of that option.
3. THE Builder SHALL omit any optional option whose supplied value is undefined.
4. THE Receipt_Document produced by the Validator or the Builder SHALL contain no null or undefined values at any depth.
5. WHERE a Part_Definition declares a default for an option, THE Part_Definition SHALL make that default available to later stages without writing the default into the Receipt_Document.

### Requirement 5: Bar values

**User Story:** As a developer, I want bar values to be negative when needed, so that I can show a loss on a chart.

#### Acceptance Criteria

1. THE Validator SHALL accept negative finite numbers as bar values.
2. WHEN a bar value is NaN or infinite, THE Validator SHALL return a Validation_Error at the Path of that value.
3. WHEN a bar value falls outside the range declared in the bar Part_Definition, THE Validator SHALL return a Validation_Error at the Path of that value.

### Requirement 6: Embedded images

**User Story:** As a developer, I want images embedded in the document, so that the Station needs no access to the original app files.

#### Acceptance Criteria

1. THE Image_Data SHALL be embedded in the Receipt_Document as encoded data together with its declared width, height and byte size.
2. WHEN the decoded length of the Image_Data differs from its declared byte size, THE Validator SHALL return a Validation_Error at the Path of the image Part.
3. WHEN the Image_Data cannot be decoded, THE Validator SHALL return a Validation_Error at the Path of the image Part.
4. WHEN the declared width or height exceeds the corresponding Limit, THE Validator SHALL return a Validation_Error at the Path of the image Part.
5. WHEN the declared byte size exceeds the image byte Limit, THE Validator SHALL return a Validation_Error at the Path of the image Part.
6. THE Receipt_Document SHALL contain no references to external files or URLs for image content.
7. THE image Part_Definition SHALL declare an optional Alignment option with the values `left`, `center` and `right`, and a default of `left`.
8. THE image Part_Definition SHALL declare an optional `fill` boolean option with a default of false.
9. THE image Part_Definition SHALL declare an optional `widthMm` option that holds the physical image width in millimetres.
10. WHEN a `widthMm` value is not a positive finite number or exceeds the image width Limit in millimetres, THE Validator SHALL return a Validation_Error at the Path of that value.
11. WHEN an image Part has both `fill` set to true and a `widthMm` value, THE Validator SHALL accept the image Part.
12. THE image Part_Definition description SHALL state that `fill` takes precedence over `widthMm`, matching the `receipt-layout` image width rules.

### Requirement 7: Priority and variants

**User Story:** As a layout author, I want every part to carry a priority and shorter variants, so that layout can fit content to a length budget later.

#### Acceptance Criteria

1. THE Part_Registry SHALL allow every Part_Definition except Cut to carry an optional Priority option.
2. THE Part_Registry SHALL allow every Part_Definition except Cut to carry an optional Variants option.
3. WHEN a Priority value is not an integer within the range declared by the Part_Registry, THE Validator SHALL return a Validation_Error at the Path of the Priority.
4. WHEN a Variant is not a valid Part of the same name as its parent Part, THE Validator SHALL return a Validation_Error at the Path of that Variant.
5. THE Validator SHALL validate each Variant under the same rules and Limits as top-level Parts.
6. THE Validator SHALL count each Variant toward the maximum Part count.

### Requirement 8: Custom parts and expansion

**User Story:** As an app developer, I want to define custom parts, so that I can reuse app-specific layouts while the Station needs no knowledge of my app.

#### Acceptance Criteria

1. THE Expander SHALL accept Custom_Part definitions from an application, each declaring a name and a function that returns standard Parts.
2. WHEN a Receipt_Document contains a Custom_Part at any nesting depth, THE Expander SHALL replace it with the standard Parts that its definition returns.
3. THE Expander SHALL return a Receipt_Document that contains only Parts from the Part_Registry.
4. WHEN a Custom_Part definition returns a value that is not valid standard Parts, THE Expander SHALL return a Validation_Error at the Path of the Custom_Part.
5. WHEN a Custom_Part expands to another Custom_Part, THE Expander SHALL expand the result until no Custom_Parts remain, up to the expansion depth Limit.
6. IF expansion exceeds the expansion depth Limit or the maximum Part count, THEN THE Expander SHALL return a Validation_Error at the Path of the Custom_Part that exceeded the Limit.
7. IF a Custom_Part definition throws an exception, THEN THE Expander SHALL return a Validation_Error at the Path of that Custom_Part and continue without throwing.
8. WHEN the Validator receives a Custom_Part name, THE Validator SHALL return a Validation_Error at the Path of that Part stating that Custom_Parts must be expanded first.
9. THE Receipt_Document that leaves an application SHALL be accepted by the Validator without any application-specific definitions.

### Requirement 9: Configurable limits

**User Story:** As an operator, I want configurable limits, so that a bug or an agent cannot cause a receipt to print forever.

#### Acceptance Criteria

1. THE Validator SHALL accept a Limits object that overrides any Default_Limits value.
2. WHERE no Limits are supplied, THE Validator SHALL apply Default_Limits.
3. THE Default_Limits SHALL set a maximum of 2000 Parts, a maximum of 20 consecutive blank lines, and a maximum nesting depth, text length, image dimension, image byte size, image width in millimetres, Indent, QR_Code data length, Table_Column count and Table cell count, each given a concrete numeric value in the design.
4. WHEN the total number of Parts, counting nested Parts and Variants, exceeds the maximum Part count, THE Validator SHALL return a Validation_Error at the Path of the first Part beyond the maximum.
5. WHEN a run of consecutive blank-line Parts or blank text lines exceeds the maximum, THE Validator SHALL return a Validation_Error at the Path of the first line beyond the maximum.
6. WHEN nesting depth exceeds the maximum nesting depth, THE Validator SHALL return a Validation_Error at the Path of the deepest allowed Container_Part and SHALL stop descending into that branch.
7. WHEN a supplied Limits value is not a positive integer, THE Validator SHALL return a failure Validation_Result that identifies the invalid Limits field.

### Requirement 10: Validation guarantees for downstream stages

**User Story:** As a layout and printing author, I want every validated document to be safe to process, so that later stages need no defensive checks for malformed content.

#### Acceptance Criteria

1. WHEN a list contains an item with no content, THE Validator SHALL return a Validation_Error at the Path of that item.
2. WHEN a Container_Part contains no child Parts and its Part_Definition requires at least one, THE Validator SHALL return a Validation_Error at the Path of that Container_Part.
3. THE Validator SHALL apply every rule in Requirements 3 to 9 and 14 to 19 to Parts at every nesting depth, including Parts inside groups, list items and Variants.
4. THE Validator SHALL reject any Custom_Part at every nesting depth.
5. THE Validator SHALL succeed only for documents in which every Part, option and value conforms to its Part_Definition.

### Requirement 11: Builder

**User Story:** As a developer, I want a builder for constructing receipts in code, so that I can write valid receipts without hand-writing JSON.

#### Acceptance Criteria

1. THE Builder SHALL provide one construction function per Part_Definition in the Part_Registry.
2. THE Builder SHALL produce a Receipt_Document with the current version identifier.
3. THE Builder SHALL expose the option names and types of each Part through the TypeScript types derived from the Part_Registry.
4. WHEN the Builder is given arguments that violate a Part_Definition, THE Builder SHALL return a Validation_Result with a failure rather than a Receipt_Document.
5. THE Builder SHALL return a Receipt_Document that the Validator accepts under the Limits supplied to the Builder.
6. WHEN the Builder constructs a Container_Part, THE Builder SHALL accept child Parts produced by the Builder.
7. WHEN a Builder function receives a plain string where Styled_Text is expected, THE Builder SHALL convert the string into Styled_Text holding one Styled_Run with that text and `bold` set to false.

### Requirement 12: JSON Schema output for agents

**User Story:** As an agent author, I want a JSON Schema for the receipt document, so that an agent can produce valid receipts.

#### Acceptance Criteria

1. THE Schema_Generator SHALL produce a JSON Schema document that is valid JSON.
2. THE Schema_Generator SHALL describe every Part in the Part_Registry, including options, limits, defaults and descriptions.
3. THE Schema_Generator SHALL describe nested Parts, Variants and Priority.
4. THE Schema_Generator SHALL exclude Custom_Parts from the JSON Schema.
5. WHEN a Limits object is supplied, THE Schema_Generator SHALL reflect those Limits in the JSON Schema where JSON Schema can express them.

### Requirement 13: Correctness properties

**User Story:** As a maintainer, I want the contract guarded by property-based tests, so that regressions are caught across arbitrary documents.

#### Acceptance Criteria

1. FOR ALL valid Receipt_Documents, serializing to JSON, parsing and validating SHALL produce a document deeply equal to the original (round-trip property).
2. FOR ALL valid Receipt_Documents, validating the validated output SHALL produce a document deeply equal to its input (idempotence property).
3. FOR ALL arbitrary input values, including values generated outside the Part_Registry, THE Validator SHALL return a Validation_Result without throwing (error-condition property).
4. FOR ALL failure Validation_Results, each Validation_Error SHALL contain a Path that resolves to a location in, or the nearest existing ancestor of, the input value, plus a non-empty message.
5. FOR ALL Receipt_Documents produced by the Builder from Test_Input_Generator inputs, THE Validator SHALL accept the result.
6. FOR ALL valid Receipt_Documents, THE document SHALL contain no null or undefined values at any depth.
7. FOR ALL documents generated by mutating a valid document with an unknown Part name, unknown option, or invalid value at any depth, THE Validator SHALL return a failure Validation_Result.
8. FOR ALL documents containing Custom_Parts at any depth, THE Expander output SHALL be accepted by the Validator when every Custom_Part definition returns valid Parts and no Limit is exceeded.
9. FOR ALL valid Receipt_Documents, THE JSON Schema produced by the Schema_Generator SHALL accept the document.
10. FOR ALL valid Receipt_Documents, mutating a Part name by one character to a name that is not declared SHALL yield a Validation_Error whose suggestion is a declared name within edit distance 1 of the mutated name.
11. FOR ALL Part_Definitions in the Part_Registry, a sample of generated documents of the fixed size given in the design SHALL contain at least one Part of that name and, for each declared option, at least one Part with that option present, so that a Part or option without Test_Input_Generator support fails a test (coverage property).
12. FOR ALL Part names in the Part_Registry, including table, qrCode and cut, the round-trip, idempotence, no-throw and Builder-validity properties in 13.1, 13.2, 13.3 and 13.5 SHALL run on generated documents that contain that Part.
13. FOR ALL strings accepted as Styled_Run text, building a textLine from the plain string SHALL produce a Part deeply equal to building the textLine from one Styled_Run with that text and `bold` set to false (shorthand property).

### Requirement 14: Standard part list

**User Story:** As a layout author, I want the standard Part names and their content options fixed in the Part_Registry, so that layout can map each Part name to its handling.

#### Acceptance Criteria

1. THE Part_Registry SHALL contain Part_Definitions named `textLine`, `blankLine`, `bar`, `image`, `group`, `list`, `listItem`, `table`, `qrCode` and `cut`.
2. THE textLine Part_Definition SHALL declare a required `text` option that holds Styled_Text.
3. THE listItem Part_Definition SHALL declare a required `text` option that holds Styled_Text and an optional `children` option that holds an ordered list of child Parts.
4. THE list Part_Definition SHALL declare a required `items` option that holds an ordered list of at least one listItem Part.
5. WHEN a list `items` option contains a Part that is not a listItem, THE Validator SHALL return a Validation_Error at the Path of that Part.
6. WHEN a listItem Part appears anywhere other than in a list `items` option, THE Validator SHALL return a Validation_Error at the Path of that listItem.
7. THE list Part_Definition SHALL declare an optional Marker_Style option named `markerStyle` with the values `numbered` and `bullet`, and a default of `bullet`.
8. WHEN a `markerStyle` value is not `numbered` or `bullet`, THE Validator SHALL return a Validation_Error at the Path of that value.

### Requirement 15: Styled runs

**User Story:** As a developer, I want to bold single words within a line of text, so that I can emphasize part of a line.

#### Acceptance Criteria

1. THE Validator SHALL accept Styled_Text only as an array of Styled_Runs, each Styled_Run being an object with exactly a `text` string and a `bold` boolean.
2. WHEN a value where Styled_Text is expected is a plain string, THE Validator SHALL return a Validation_Error at the Path of that value.
3. WHEN a Styled_Text value is an empty list, THE Validator SHALL return a Validation_Error at the Path of that value.
4. WHEN a Styled_Run has an empty `text` string, THE Validator SHALL return a Validation_Error at the Path of that Styled_Run.
5. WHEN the total number of Unicode code points across all Styled_Runs of one Styled_Text exceeds the maximum text length, THE Validator SHALL return a Validation_Error at the Path of that Styled_Text.
6. THE Validator SHALL return each Styled_Text with the same Styled_Runs in the same order as the input.

### Requirement 16: Tables

**User Story:** As a developer, I want a table Part with prioritized columns and optional header and footer rows, so that layout can fit columns to the paper width.

#### Acceptance Criteria

1. THE table Part_Definition SHALL declare a required `columns` option that holds an ordered list of Table_Columns.
2. THE Table_Column SHALL have an optional `priority` option and an optional `minWidth` option, each with a default declared in the table Part_Definition.
3. WHEN a Table_Column `priority` is not an integer within the Priority range declared by the Part_Registry, THE Validator SHALL return a Validation_Error at the Path of that value.
4. WHEN a Table_Column `minWidth` is not a positive integer or exceeds the maximum text length, THE Validator SHALL return a Validation_Error at the Path of that value.
5. WHEN a table `columns` option is an empty list, THE Validator SHALL return a Validation_Error at the Path of the `columns` option.
6. WHEN the number of Table_Columns in one Table exceeds the Table_Column count Limit, THE Validator SHALL return a Validation_Error at the Path of the first Table_Column beyond the Limit.
7. THE table Part_Definition SHALL declare a required `rows` option for body Table_Rows, an optional `headerRows` option and an optional `footerRows` option, each holding an ordered list of Table_Rows.
8. WHEN a `rows`, `headerRows` or `footerRows` option is an empty list, THE Validator SHALL return a Validation_Error at the Path of that option.
9. THE Table_Row SHALL be an ordered list of cells, each cell holding Styled_Text.
10. WHEN a Table_Row contains no cells, THE Validator SHALL return a Validation_Error at the Path of that Table_Row.
11. THE Validator SHALL accept a Table_Row whose number of cells is greater or less than the number of Table_Columns, leaving extra and missing cells to the `receipt-layout` table rules.
12. THE Validator SHALL accept a cell whose Styled_Text contains only spaces, so that a blank cell is written as a single space.
13. WHEN the total number of cells across the header, body and footer Table_Rows of one Table exceeds the Table cell count Limit, THE Validator SHALL return a Validation_Error at the Path of the first cell beyond the Limit.

### Requirement 17: Indent

**User Story:** As a developer, I want to indent Parts that produce visible output, so that I can lay out nested content.

#### Acceptance Criteria

1. THE textLine, bar, image, group, list, table and qrCode Part_Definitions SHALL each declare an optional `indent` option in Character_Cells with a default of 0.
2. WHEN an `indent` value is not a non-negative integer or exceeds the Indent Limit, THE Validator SHALL return a Validation_Error at the Path of that value.
3. WHEN an `indent` option appears on a blankLine, listItem or cut Part, THE Validator SHALL return a Validation_Error at the Path of that option.

### Requirement 18: QR codes

**User Story:** As a developer, I want a QR code Part, so that a receipt can carry a link or code that a phone can scan.

#### Acceptance Criteria

1. THE qrCode Part_Definition SHALL declare a required `data` string option that holds the content to encode.
2. WHEN a qrCode `data` value is an empty string, THE Validator SHALL return a Validation_Error at the Path of that value.
3. WHEN the UTF-8 byte length of a qrCode `data` value exceeds the QR_Code data length Limit, THE Validator SHALL return a Validation_Error at the Path of that value.
4. THE qrCode Part_Definition SHALL declare no content options other than `data` and `indent`.

### Requirement 19: Cut

**User Story:** As a developer, I want a cut Part, so that I can mark where the paper is cut. A cut has no shorter form and must not be dropped to save length, so Priority and Variants do not apply to it.

#### Acceptance Criteria

1. THE cut Part_Definition SHALL declare no options, including no Priority and no Variants.
2. WHEN a cut Part carries any option, including `priority` or `variants`, THE Validator SHALL return a Validation_Error at the Path of that option.
3. THE Validator SHALL count each cut Part toward the maximum Part count.
