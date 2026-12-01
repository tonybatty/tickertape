# Requirements Document

## Introduction

The component library is ten pieces that print on the receipt itself: a masthead, a section bar, a field with leader dots, a tear-off stub, a tick list, a drop cap, an ornament, a badge, a callout and a bar chart. The Story dispenser and the Morning Paper will use them. This spec does not decide those apps or the story library.

The pieces live in `kit/core/src/components/`. Each piece is a custom part. It is written with the `expand` mechanism in `kit/core/src/expand.ts`, so it turns into standard Parts (`textLine`, `blankLine`, `bar`, `group`, `table`) and gets layout, the length budget and the paper-width rules for free. A piece draws nothing of its own. It cannot draw outside its box, because only `layout` and `render` place dots.

There are two skins: an everyday look and a Halloween look. A skin is plain data. It may change weight, case, rules, frames and ornaments. It never changes a column count.

Every piece gets the same tests. They are generated from the piece's own definition, and run at three paper widths (384, 512 and 576 dots) in every skin. A script, `pnpm gallery`, draws every piece at 58 mm and 80 mm in both skins, and the pictures are committed as golden images.

Conventions used in this document:

- A dot is one pixel of the print head. Sizes are in dots. Columns are always worked out from dots with `metrics` in `kit/core/src/layout/metrics.ts`: `floor(width / font.cellWidth)`.
- Paper width means `PrinterProfile.paperWidth`: 384 dots for 58 mm, 576 dots for 80 mm, and 512 dots for the real printers between them.
- A part's behaviour on wider paper follows `.kiro/steering/receipt-design.md`: wider paper never makes a part taller unless the narrow page had to drop or shrink something, and the part says so.
- The pieces are listed in priority order. The order is also the cut order, and the last piece is cut first. The first seven form a safe minimum. They are the pieces the two apps use.

## Glossary

- **Component**: One of the ten pieces. Also called a piece.
- **Component_Definition**: The data and code that describe one Component: its name, options, skin fields, wider-paper behaviour and `build` function.
- **Component_Context**: The facts about the paper that a Component needs, worked out from the validated printer profile: `contentWidth` and `cellWidth` and `lineHeight` and `dotsPerMm` in dots, and `columns`.
- **Role**: A named text style that an app can ask for: `title`, `heading` or `body`. A Role is never a size.
- **Skin**: Plain data with an `id`, a style for each Role, and a table of marks for each piece.
- **Mark**: A short string a skin supplies for a piece, such as a rule character, a frame or an ornament motif.
- **Skin_Field**: A Mark a piece asks for, with the exact number of cells it must fill.
- **Skin_Error**: `{ skin, piece, field, message }`, returned when a skin would change a column count or holds a character that a font face cannot print.
- **Generated_Suite**: The tests that run from a Component_Definition, with no per-piece test code for the four shared proofs.
- **Reading_Text**: The text items of a Page in reading order (by `y`, then by `x`), joined, with spaces, line breaks and the invisible characters of `kit/core/src/layout/chars.ts` removed, and ASCII letters set to lower case.
- **Test_Widths**: 384, 512 and 576 dots. For 512 the printer profile has a `printHeadWidth` of 576, so the Placement_Offset is 32.
- **Gallery**: The four pictures made by `pnpm gallery`: every piece, at 58 mm and 80 mm, in each skin.
- **Safe_Minimum**: The first seven pieces in the priority order: masthead, section bar, field, stub, tick list, drop cap, ornament. The Story dispenser and the Morning Paper use these seven.

## Requirements

### Requirement 1: Expand can tell a piece the paper

**User Story:** As an app developer, I want a piece to know how wide the paper is, so that a masthead can fill the width and a field can work out how many leader dots to print.

#### Acceptance Criteria

1. THE SYSTEM SHALL let `expand` take an optional fifth argument, `context`, and pass it to the `expand` function of each Custom_Part definition as the second argument.
2. WHEN `context` is not given, THE SYSTEM SHALL call each `expand` function with its options only, so every existing caller and test behaves as before.
3. THE SYSTEM SHALL provide `contextFor(profile)`, which validates the profile with `validateProfile` and returns a Component_Context. WHEN the profile is not valid, THE SYSTEM SHALL return the same `{ ok: false, field, message }` failure that `validateProfile` gives.
4. THE SYSTEM SHALL work out `columns` in the Component_Context with `metrics(contentWidth, font)`, and SHALL NOT work out a column count in any other place.
5. WHEN a piece is expanded without a Component_Context, THE SYSTEM SHALL report an error at the path of the piece that says the piece needs the paper width and names the fix.
6. THE SYSTEM SHALL NOT change the input document, the definitions or the context.

### Requirement 2: The component definition

**User Story:** As a developer adding a piece, I want one definition that says everything about it, so that the tests, the gallery and the skin checks can all be driven from it.

#### Acceptance Criteria

1. THE SYSTEM SHALL describe each Component with one Component_Definition that holds: `name`, `description`, `options`, `skinFields`, `widerPaper`, `build`, `textOf` and `sample`.
2. THE SYSTEM SHALL build each piece only from the standard Parts in `kit/core/src/parts/`, and `build` SHALL return exactly one `group` Part whose children are those Parts.
3. WHEN a piece is given a `priority` option, THE SYSTEM SHALL copy it to the `group`, so that the length budget keeps or removes the whole piece as one unit.
4. THE SYSTEM SHALL state in `widerPaper` how the piece behaves on wider paper. It SHALL have a `behaviour` of `fills` or `keeps-size`, and a `says` sentence in plain words.
5. WHEN a piece is given an option that its definition does not list, a value of the wrong kind, or a value outside its limits, THE SYSTEM SHALL make `expand` return an error at the path of the piece that names the piece and the option, and SHALL NOT throw.
6. THE SYSTEM SHALL give each option a name, a kind (`text`, `integer`, `boolean`, `choice` or `rows`), whether it is required, and its limits, so that a generator can make valid options from the definition alone.
7. THE SYSTEM SHALL give `textOf(options)` as the list of text strings from the options that must appear on the paper, and `sample` as one fixed set of options for the gallery.

### Requirement 3: Roles and sizes

**User Story:** As an app developer, I want to name a role, never a size, so that the same receipt works on every paper and in every skin.

#### Acceptance Criteria

1. THE SYSTEM SHALL accept no option that names a size, a font or a number of columns. THE SYSTEM SHALL name text styles only by Role.
2. THE SYSTEM SHALL give the Role style of each text run from the skin: whether it is bold, and whether ASCII letters are set to upper case.
3. THE SYSTEM SHALL set upper case only for the letters `a` to `z`, so that a skin never changes the length of a text.
4. THE SYSTEM SHALL state every fixed size of a piece in dots in `kit/core/src/components/sizes.ts`, and SHALL work out its columns from those dots with the Component_Context, never from a fixed column count.
5. THE SYSTEM SHALL use only the three Roles and SHALL NOT scale, slant, underline or invert any text, because a document cannot ask for them.

### Requirement 4: Skins

**User Story:** As someone who wants a Halloween paper, I want a skin to change the look without touching the layout, so that nothing shifts and nothing is cut off.

#### Acceptance Criteria

1. THE SYSTEM SHALL hold a Skin as plain data: `{ id, label, roles, marks }`, where `roles` has a style for `title`, `heading` and `body`, and `marks` holds, for each piece name, one string for each of the piece's Skin_Fields.
2. THE SYSTEM SHALL provide two skins, `everyday` and `halloween`.
3. THE SYSTEM SHALL apply a skin only through its data. No code path SHALL test a skin's `id` or name.
4. THE SYSTEM SHALL provide `defineSkin(skin, definitions)`, which checks every Skin_Field of every definition. WHEN a Mark does not have exactly the number of cells its Skin_Field asks for, or a Skin_Field has no Mark, THE SYSTEM SHALL refuse the skin and return a Skin_Error that names the skin, the piece and the field, and says how many cells it has and how many it must have.
5. WHEN a Mark holds a character that is not in both `bodyFont.characters` and `smallFont.characters`, THE SYSTEM SHALL refuse the skin with a Skin_Error naming the skin, the piece, the field and the character.
6. WHEN a skin is refused, THE SYSTEM SHALL NOT add it, and SHALL return every Skin_Error, not only the first.
7. THE SYSTEM SHALL return Component parts only for a skin that `defineSkin` accepted. An unchecked skin SHALL NOT type-check as a skin.
8. THE SYSTEM SHALL make the Halloween look clearly different from the everyday look on the Gallery: bold text in every Role, upper case in `title` and `heading`, heavier rules, and different ornaments and frames. Both skins SHALL fit the same columns.
9. WHEN the same piece, options and paper are laid out in two accepted skins, THE SYSTEM SHALL give the same number of rows, and the same row heights.

### Requirement 5: Behaviour on wider paper

**User Story:** As someone who prints on 58 mm and 80 mm paper, I want a wide receipt to be no longer than a narrow one, so that paper is not wasted and a masthead looks right on both.

#### Acceptance Criteria

1. WHEN the same piece and options are laid out on wider paper, THE SYSTEM SHALL give a total height that is no greater than on the narrow paper, unless layout reported `column-dropped`, `truncated`, `image-scaled`, `qr-scaled` or `qr-unfit` for the narrow page.
2. WHEN a piece has `widerPaper.behaviour` of `keeps-size`, THE SYSTEM SHALL draw it with the same width and height in dots on every paper width.
3. WHEN a piece has `widerPaper.behaviour` of `fills`, THE SYSTEM SHALL let its rules, ornament rows and wrapped text use the whole Content_Width.
4. THE SYSTEM SHALL keep every Placed_Item of a piece inside the Content_Width, between the Placement_Offset and the Placement_Offset plus the paper width.

### Requirement 6: One-bit output and printable characters

**User Story:** As someone with a thermal printer, I want no grey, no solid black slab and no missing letters, so that a receipt prints clean.

#### Acceptance Criteria

1. THE SYSTEM SHALL draw every piece as one-bit dots only, from text, rule characters and the `bar` Part. It SHALL use no `image` Part and no grey.
2. THE SYSTEM SHALL use for its own marks and rules only characters that are in both `bodyFont.characters` and `smallFont.characters`, which are the Required_Characters of the raster-encoding spec.
3. THE SYSTEM SHALL make no band of near-solid black longer than 20 mm. A band is a window 20 mm wide and 8 dots tall whose dots are more than 85 per cent ink.
4. THE SYSTEM SHALL keep a `bar` Part of a piece no longer than the largest whole number of cells that fits in 20 mm.
5. THE SYSTEM SHALL use bold only through the `bold` flag of a text run, so that the rule of `render` applies: bold never fills in a letter.

### Requirement 7: Generated tests

**User Story:** As the person who will leave a build running overnight, I want every piece checked the same way, from its own definition, so that a new piece cannot skip a proof.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `describeComponent(definition)`, which registers a Generated_Suite for that definition at every Test_Width and in every accepted skin, with no per-piece test code for AC 2 to 5.
2. THE SYSTEM SHALL prove that a piece never fails on valid options: for valid options that `fast-check` makes from the definition, `expand`, `layout` and `render` each return success.
3. THE SYSTEM SHALL prove that a piece stays inside the paper: no Placed_Item lies before the Placement_Offset or past the Placement_Offset plus the paper width.
4. THE SYSTEM SHALL prove that a piece loses no words: every word of `textOf(options)`, after the cleaning that gives Reading_Text, appears in the Reading_Text of the Page as an in-order run of characters. A word that holds a character the font lacks is excused WHEN layout reported `unsupported-character`. The whole piece is excused WHEN layout reported `truncated`, `column-dropped` or `part-removed`.
5. THE SYSTEM SHALL prove that a piece leaves its input unchanged: with the document, the options and the context deep-frozen, `expand` and `layout` return a result and the inputs are deeply equal to clones taken before.
6. THE SYSTEM SHALL also check, for every piece, the rules in Requirements 5 and 6 and the rule in AC 4.9 of Requirement 4.
7. THE SYSTEM SHALL add these specific checks: a masthead is never taller on wider paper (Requirement 8); a stub keeps its 58 mm size (Requirement 15); a skin that would change a column count is refused (Requirement 4); and the drop cap rule (Requirement 17).
8. THE SYSTEM SHALL fail the suite, naming the piece, the skin and the paper width, WHEN a definition lacks any of the fields in Requirement 2, or when `widerPaper.says` is empty.
9. THE SYSTEM SHALL run each property with at least 100 cases, and SHALL carry the tag `// Feature: component-library, Property N` on each.

### Requirement 8: Masthead

**User Story:** As the owner of a paper, I want a masthead that fills the width of the paper and gives the paper its name, so that a receipt looks like a title page.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide a `masthead` piece with a required `title` (1 to 40 characters) and an optional `tagline` (1 to 60 characters).
2. THE SYSTEM SHALL print, in order: an ornament row, the title in the `title` Role, the tagline in the `body` Role if given, and a heavy rule row.
3. THE SYSTEM SHALL fill the ornament row and the rule row to the whole number of columns of the Content_Width, so that they are wider on wider paper.
4. THE SYSTEM SHALL centre the title and the tagline when each fits on one line, and set them at the left when it wraps.
5. WHEN a masthead is laid out on wider paper, THE SYSTEM SHALL NOT make it taller. WHEN the title and the tagline each fit on one line at 384 dots, THE SYSTEM SHALL give the same height at 384, 512 and 576 dots.
6. THE SYSTEM SHALL ask each skin for two Marks: `motif` (3 cells) and `rule` (1 cell).

### Requirement 9: Section bar

**User Story:** As a reader, I want a heading with a rule that runs to the edge of the paper, so that sections are easy to find.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide a `sectionBar` piece with a required `title` (1 to 60 characters).
2. THE SYSTEM SHALL print the title in the `heading` Role, then a rule row filled to the whole number of columns.
3. WHEN the title is longer than one line, THE SYSTEM SHALL wrap it and SHALL NOT cut it.
4. THE SYSTEM SHALL ask each skin for one Mark: `rule` (1 cell).

### Requirement 10: Badge

**User Story:** As a reader, I want a short label in a frame, such as "New" or "Ghost story", so that a kind of thing stands out.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide a `badge` piece with a required `text` (1 to 24 characters) and an optional `align` of `left`, `centre` or `right`, with `left` as the default.
2. THE SYSTEM SHALL print one line: the `open` Mark, the text in the `heading` Role, then the `close` Mark.
3. THE SYSTEM SHALL position the badge by `align`, worked out from columns, and its width and height SHALL be the same on every paper width.
4. THE SYSTEM SHALL ask each skin for two Marks: `open` (2 cells) and `close` (2 cells). Its `widerPaper.behaviour` SHALL be `keeps-size`.

### Requirement 11: Callout

**User Story:** As a reader, I want a note set apart between two rules, so that a warning or a tip is not lost in the text.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide a `callout` piece with a required `text` (1 to 400 characters) and an optional `label` (1 to 20 characters).
2. THE SYSTEM SHALL print a top rule row, the label in the `heading` Role if given, the text in the `body` Role set in by one cell, and a bottom rule row.
3. THE SYSTEM SHALL make each rule row a `corner` Mark, then the `rule` Mark repeated, then the `corner` Mark, filling the columns.
4. THE SYSTEM SHALL wrap the text and SHALL NOT cut it.
5. THE SYSTEM SHALL ask each skin for two Marks: `corner` (1 cell) and `rule` (1 cell).

### Requirement 12: Tick list

**User Story:** As a reader, I want a list of things with a box or a tick in front of each, so that I can use the paper as a checklist.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide a `tickList` piece with a required `items` of 1 to 12 rows, each with a `text` (1 to 80 characters) and an optional `done` flag that defaults to false.
2. THE SYSTEM SHALL print each item as a row of a `table` with two columns: the Mark in a column one cell wide, and the text in the other, so that a wrapped item lines up under its first line.
3. THE SYSTEM SHALL use the `todo` Mark for an item that is not done and the `done` Mark for one that is, and the text in the `body` Role.
4. THE SYSTEM SHALL ask each skin for two Marks: `todo` (1 cell) and `done` (1 cell).

### Requirement 13: Ornament

**User Story:** As a designer, I want a row of decoration to break up a page, so that a long receipt has a pause in it.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide an `ornament` piece with an optional `length` of `short` or `full`, with `full` as the default.
2. THE SYSTEM SHALL print one row: the `motif` Mark repeated, set in the middle of the Content_Width.
3. WHEN `length` is `full`, THE SYSTEM SHALL repeat the motif as many times as fit in the columns.
4. WHEN `length` is `short`, THE SYSTEM SHALL repeat it as many times as fit in `SHORT_ORNAMENT_DOTS` dots, the same on every paper width.
5. THE SYSTEM SHALL ask each skin for one Mark: `motif` (3 cells).

### Requirement 14: Field with leader dots

**User Story:** As a reader of a price list or a score table, I want a label and a value joined by a line of dots, so that my eye can follow across the row.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide a `field` piece with a required `label` (1 to 60 characters) and a required `value` (1 to 30 characters).
2. WHEN the label, the value, two spaces and at least two leader cells fit in the columns, THE SYSTEM SHALL print one row: the label, a space, the `leader` Mark repeated to fill the gap, a space, then the value, so the value ends at the right edge of the Content_Width.
3. WHEN they do not fit, THE SYSTEM SHALL print the label wrapped, then the value on its own row at the right edge, or at the left if the value is wider than the columns. It SHALL NOT cut either.
4. THE SYSTEM SHALL set the label in the `body` Role and the value in the `heading` Role.
5. THE SYSTEM SHALL ask each skin for one Mark: `leader` (1 cell).

### Requirement 15: Tear-off stub

**User Story:** As someone who hands out a ticket, I want a stub that is the same size on 58 mm and 80 mm paper, so that it fits the same holder.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide a `stub` piece with a required `title` (1 to 24 characters), a required `code` (1 to 24 characters) and an optional `note` (1 to 30 characters).
2. THE SYSTEM SHALL print, in order: a perforation row, the title in the `heading` Role, the code in the `title` Role, the note in the `body` Role if given, and a perforation row.
3. THE SYSTEM SHALL make the stub `STUB_DOTS` wide, which is 384 dots (58 mm), and SHALL work out its columns from that, so on wider paper it keeps its width and its height.
4. THE SYSTEM SHALL set the stub in the middle of wider paper, by an indent worked out from columns.
5. THE SYSTEM SHALL keep each text line of the stub shorter than the stub's columns, so that no line wraps on any paper width.
6. THE SYSTEM SHALL ask each skin for one Mark: `perforation` (2 cells), repeated to fill the stub. Its `widerPaper.behaviour` SHALL be `keeps-size`.

### Requirement 16: Bar chart

**User Story:** As a reader, I want a small chart of a few numbers, so that I can see which is biggest without reading every digit.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide a `barChart` piece with an optional `title` (1 to 40 characters) and a required `items` of 2 to 8 rows, each with a `label` (1 to 20 characters) and a whole-number `value` from 0 to 1,000,000.
2. THE SYSTEM SHALL print the title in the `heading` Role if given, a `table` with one row for each item (label, then value), a run of `bar` Parts in the same order, and an axis row.
3. THE SYSTEM SHALL scale all the bars together, as `layout` scales one run of adjacent bars, so the largest value gets the longest bar.
4. THE SYSTEM SHALL cap the bars at the largest whole number of cells that fits in 20 mm, using the bar Part's `indent`, so that no bar is longer than 20 mm on any paper width.
5. THE SYSTEM SHALL ask each skin for one Mark: `axis` (1 cell), repeated across the width of the bars.

### Requirement 17: Drop cap

**User Story:** As a reader of a story, I want the first letter set apart, so that a story begins like a story in a book.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide a `dropCap` piece with a required `text` (1 to 600 characters).
2. THE SYSTEM SHALL print the text as one `table` row with two columns. The first column holds the cap letter in the `title` Role, and the second holds the rest of the text in the `body` Role. A wrapped line of the rest lines up under the first, with the first column left empty.
3. THE SYSTEM SHALL set a letter and never a quotation mark. WHEN the text starts, after any spaces, with an opening quotation mark or other punctuation, THE SYSTEM SHALL use the first letter after it as the cap, and the punctuation SHALL stay in the first column as normal text in the `body` Role, in front of the cap.
4. WHEN the text starts with more than three punctuation characters, or with a digit, or has no letter after its punctuation, THE SYSTEM SHALL print the text as plain `body` text with no cap, and SHALL NOT report an error.
5. THE SYSTEM SHALL ask each skin for no Marks.

### Requirement 18: The library, its order and its cut line

**User Story:** As the person running a time-boxed build, I want the pieces in a known order, so that I can cut from the end if time runs out.

#### Acceptance Criteria

1. THE SYSTEM SHALL list the pieces in this order, in `kit/core/src/components/index.ts`: `masthead`, `sectionBar`, `field`, `stub`, `tickList`, `dropCap`, `ornament`, `badge`, `callout`, `barChart`.
2. THE SYSTEM SHALL drive the Generated_Suite, the skin checks and the Gallery from that one list, so that removing a piece from the list and deleting its files removes it everywhere and breaks nothing else.
3. THE SYSTEM SHALL name the first seven pieces as the Safe_Minimum in a comment on the list, with the reason: the apps use these seven, and `.kiro/steering/roadmap.md` cuts components from ten to seven, last first.
4. THE SYSTEM SHALL provide `componentParts(skin)`, which returns the `CustomPartDefinition` list of the pieces for an accepted skin, ready to pass to `expand`.
5. THE SYSTEM SHALL export from `kit/core/src/index.ts`: `componentParts`, `contextFor`, `defineSkin`, `everydaySkin`, `halloweenSkin`, and the types `Skin`, `AcceptedSkin`, `ComponentDefinition` and `ComponentContext`.

### Requirement 19: Gallery

**User Story:** As Tony, I want to look at a picture of every piece on both papers in both skins, so that I can judge them by eye.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `pnpm gallery`, wired in the root `package.json` the way `sample:raster` is, to `kit/core/scripts/render-gallery.ts`.
2. THE SYSTEM SHALL write four PNGs to `kit/core/out/gallery/` (or `GALLERY_OUT_DIR`): `gallery-everyday-58mm.png`, `gallery-everyday-80mm.png`, `gallery-halloween-58mm.png` and `gallery-halloween-80mm.png`. Each holds every piece in the list, each built from its `sample`, with a blank line between them.
3. THE SYSTEM SHALL draw them with `expand`, `layout`, `render` and `pngDriver` from `kit/core/src/raster/`, using `PROFILE_58MM` and `PROFILE_80MM`.
4. THE SYSTEM SHALL commit four golden images in `kit/core/test/components/golden/` with the same names, and a test SHALL compare each render with its golden dot for dot, with `checkGolden` from `kit/core/test/raster/golden.helpers.ts`.
5. WHEN the script cannot make a folder, write a file or lay out a document, THE SYSTEM SHALL print a message that names the step and exit with code 1.
6. THE SYSTEM SHALL keep `kit/core/out/` out of git, as `pnpm sample:raster` does.

### Requirement 20: Offline and repeatable

**User Story:** As someone who runs the tests on any machine, I want no browser, printer or network, and the same dots every time.

#### Acceptance Criteria

1. THE SYSTEM SHALL run all of its tests with no browser, no printer and no network, in Node, with no DOM.
2. THE SYSTEM SHALL give the same document and profile the same dots. `expand`, `layout` and `render` run twice SHALL give equal Bitmaps.
3. THE SYSTEM SHALL use no randomness and no clock in `kit/core/src/components/`.
4. THE SYSTEM SHALL add no dependency.
