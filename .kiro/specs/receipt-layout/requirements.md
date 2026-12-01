# Requirements Document

## Introduction

Receipt Layout turns a validated Receipt_Document and a Printer_Profile into a Page: a list of positioned items measured in dots, together with a record of which rows each Part produced, the total paper length in millimetres, a plain text version of the receipt, and a Layout_Report of anything that was dropped, truncated or unsupported. The Receipt_Document model is defined in the `receipt-document` spec, including Priority and Variants, which this feature consumes.

Layout is a pure function of its inputs. It does not talk to a printer, encode printer commands or rasterize anything. A later stage renders or prints the Page. The code lives in `kit/core`.

Assumptions made in this document, to be confirmed in design:

- A dot is the smallest addressable unit in both axes, and every coordinate and size in a Page is an integer number of dots.
- Cutter is the feed distance in millimetres that the Printer_Profile adds below the last row so the printed content clears the cutter.
- Band_Limit is the maximum height in dots of one Band, which is the largest vertical slice the printer can render in a single pass.
- Print_Head_Width is the width of the physical print head in dots. Paper narrower than the head is centered on the head, so the Placement_Offset is half the difference between the two widths.
- Each Font has a fixed advance width in dots per character cell and a fixed line height in dots.
- Any text-bearing Part in the receipt-document model (text lines, list items, table cells) may carry Styled_Runs. The exact Part names are taken from the Part_Registry.

## Glossary

- **Layout_Engine**: The component that converts a Receipt_Document and a Printer_Profile into a Page.
- **Receipt_Document**: The versioned document of ordered Parts defined by the receipt-document spec.
- **Part**: An element of a Receipt_Document, as defined by the receipt-document spec.
- **Priority**: The integer option on a Part that the Layout_Engine uses to decide which Parts give way under the Length_Budget. A lower Priority value gives way before a higher one, except where the Part_Registry declares otherwise.
- **Variants**: The ordered list of shorter alternative versions of a Part, as defined by the receipt-document spec.
- **Printer_Profile**: A plain data object describing a printer: Paper_Width, Content_Width, Dots_Per_Mm, Cutter, Band_Limit, Print_Head_Width and Font.
- **Paper_Width**: The width of the paper in dots. The supported values are 384, 512 and 576.
- **Content_Width**: An optional width in dots, no greater than Paper_Width, that is narrower than the paper. When absent, Content_Width equals Paper_Width.
- **Available_Width**: The Content_Width in dots, reduced by any indent of the enclosing Part.
- **Dots_Per_Mm**: The positive number of dots per millimetre of the printer, used to convert dots to millimetres.
- **Cutter**: The feed distance in millimetres added below the last row of a Page.
- **Band_Limit**: The maximum height in dots of one Band.
- **Band**: A horizontal slice of a Page no taller than the Band_Limit.
- **Print_Head_Width**: The width of the physical print head in dots.
- **Placement_Offset**: The horizontal shift in dots that places Paper_Width paper on a Print_Head_Width head.
- **Font**: The character set, character cell width in dots and line height in dots used for text.
- **Columns**: The number of character cells that fit in the Available_Width, calculated as the Available_Width divided by the character cell width, rounded down.
- **Glyph**: The drawn form of one character in the Font.
- **Unsupported_Character**: A character for which the Font has no Glyph.
- **Placed_Item**: One positioned element of a Page (a text run, a rule, a bar or an image) with integer x, y, width and height in dots.
- **Row**: One horizontal line of output on a Page, identified by an index counted from 0 at the top.
- **Part_Span**: The record of the first Row and the number of Rows that a Part produced, keyed by the Path of the Part.
- **Page**: The output of the Layout_Engine: Placed_Items, Part_Spans, total length in mm, Plain_Text and Layout_Report.
- **Plain_Text**: A text-only version of the Page with one line per Row.
- **Layout_Report**: The list of Layout_Notes produced during layout.
- **Layout_Note**: A record with a kind, the Path of the Part concerned and kind-specific details. The kinds are unsupported-character, column-dropped, truncated, extra-cells, image-scaled, variant-used and part-removed.
- **Styled_Run**: A span of text within one text-bearing Part that carries its own style, such as bold.
- **Table**: A Part that arranges cells in Rows and columns.
- **Table_Column**: One column of a Table, with a Priority, a minimum width and a width setting.
- **Truncation_Marker**: A visible character sequence, an ellipsis, that the Layout_Engine places at the point where text was cut to fit.
- **Hanging_Indent**: An indent where wrapped lines of a list item start under the first character of the item text, not under the item marker.
- **Length_Budget**: An optional maximum total paper length in mm supplied to the Layout_Engine.
- **Layout_Options**: The optional settings supplied to the Layout_Engine, including the Length_Budget and image fill settings.

## Requirements

### Requirement 1: Printer profiles as data

**User Story:** As a developer, I want printer profiles to be plain data, so that I can add or change a printer without changing code.

#### Acceptance Criteria

1. THE Printer_Profile SHALL be representable as plain JSON values.
2. THE Printer_Profile SHALL declare a Paper_Width, Dots_Per_Mm, Cutter, Band_Limit, Print_Head_Width and Font.
3. THE Printer_Profile SHALL accept an optional Content_Width.
4. THE Layout_Engine SHALL accept a Paper_Width of 384, 512 or 576 dots.
5. IF a Printer_Profile has a Paper_Width other than 384, 512 or 576, THEN THE Layout_Engine SHALL return a failure result that names the Paper_Width field.
6. IF a Printer_Profile has a Content_Width that is greater than its Paper_Width or less than the width of one character cell, THEN THE Layout_Engine SHALL return a failure result that names the Content_Width field.
7. IF a Printer_Profile has a Dots_Per_Mm, Band_Limit or Print_Head_Width that is not a positive number, or a Cutter that is a negative number, THEN THE Layout_Engine SHALL return a failure result that names the invalid field.
8. IF a Printer_Profile has a Print_Head_Width smaller than its Paper_Width, THEN THE Layout_Engine SHALL return a failure result that names the Print_Head_Width field.
9. THE Layout_Engine SHALL read every printer-specific value from the Printer_Profile and SHALL contain no per-printer constants.

### Requirement 2: Columns calculated from dots

**User Story:** As a developer, I want the column count worked out from the available dots, so that any printer width lays out correctly without hardcoded values.

#### Acceptance Criteria

1. THE Layout_Engine SHALL calculate Columns as the Available_Width divided by the Font character cell width, rounded down.
2. WHERE a Printer_Profile declares a Content_Width, THE Layout_Engine SHALL calculate Columns from the Content_Width.
3. WHEN a Part has an indent, THE Layout_Engine SHALL calculate the Columns for that Part from the Available_Width after the indent.
4. THE Layout_Engine SHALL contain no fixed Columns value for any Paper_Width.
5. WHEN the Available_Width is not an exact multiple of the character cell width, THE Layout_Engine SHALL leave the remaining dots empty and SHALL NOT place any Placed_Item in them.

### Requirement 3: Character support and reporting

**User Story:** As a user, I want every character the font supports to print correctly, and any unsupported character reported, so that a receipt never silently shows the wrong text.

#### Acceptance Criteria

1. WHEN text contains a character for which the Font has a Glyph, including £, €, the degree symbol, accented letters and curly quotes, THE Layout_Engine SHALL place that character in the Page unchanged.
2. WHEN text contains an Unsupported_Character, THE Layout_Engine SHALL add an unsupported-character Layout_Note that contains the character, the Path of the Part and the character position within the text of that Part.
3. THE Layout_Engine SHALL report each Unsupported_Character occurrence as a separate Layout_Note.
4. WHEN text contains an Unsupported_Character, THE Layout_Engine SHALL place a single visible placeholder cell at that position, so that the Rows keep their width.
5. THE Layout_Engine SHALL NOT replace an Unsupported_Character with any other character that is not the placeholder cell.
6. THE Plain_Text SHALL contain the same character at each position as the Page, including the placeholder cell for an Unsupported_Character.
7. THE Layout_Engine SHALL count one Unicode code point as one character for width and position purposes.

### Requirement 4: Table line width

**User Story:** As a user, I want every table line to fill exactly the paper width, so that tables line up on the receipt.

#### Acceptance Criteria

1. THE Layout_Engine SHALL produce every Table Row with a width equal to the Available_Width of the Table.
2. WHEN the sum of the minimum widths of the Table_Columns exceeds the Columns of the Table, THE Layout_Engine SHALL drop whole Table_Columns in ascending Priority order until the remaining minimum widths fit.
3. WHEN two Table_Columns have the same Priority, THE Layout_Engine SHALL drop the one with the higher column index first.
4. WHEN the Layout_Engine drops a Table_Column, THE Layout_Engine SHALL add a column-dropped Layout_Note that contains the Path of the Table and the index of the dropped Table_Column.
5. WHEN Table_Columns are dropped, THE Layout_Engine SHALL keep the remaining Table_Columns in their original order.
6. IF a single Table_Column remains and its minimum width still exceeds the Columns of the Table, THEN THE Layout_Engine SHALL truncate that Table_Column to the Columns of the Table under Requirement 5.
7. WHEN a Table_Column drops out, THE Layout_Engine SHALL drop the cells of that column in every Row of the Table, including header and footer Rows.

### Requirement 5: Truncation markers and numbers

**User Story:** As a user, I want anything cut short to be visibly marked, and numbers never shortened, so that I never read a wrong figure.

#### Acceptance Criteria

1. WHEN the Layout_Engine truncates text to fit, THE Layout_Engine SHALL end the truncated text with the Truncation_Marker.
2. WHEN the Layout_Engine truncates text, THE Layout_Engine SHALL add a truncated Layout_Note that contains the Path of the Part and the number of characters removed.
3. THE Layout_Engine SHALL fit the Truncation_Marker and the retained text within the available width of the text.
4. THE Layout_Engine SHALL NOT truncate a cell or text run that is numeric, meaning it consists only of digits, sign, decimal separator, grouping separator, currency symbol, percent sign and spaces.
5. WHEN a numeric cell does not fit its Table_Column, THE Layout_Engine SHALL give the Table_Column the width the number needs by taking width from non-numeric Table_Columns first.
6. IF a numeric value does not fit even when every other Table_Column is dropped or at minimum width, THEN THE Layout_Engine SHALL drop non-numeric Table_Columns in ascending Priority order and add a column-dropped Layout_Note for each.
7. IF a numeric value is wider than the Columns of its Table with only its own Table_Column left, THEN THE Layout_Engine SHALL place the number in full across the available width and SHALL add a truncated Layout_Note with the Path of the cell, kind overflow, instead of shortening the number.
8. WHEN text is shortened by choosing a Variant, THE Layout_Engine SHALL NOT add a Truncation_Marker, because the Variant is complete text supplied by the document.

### Requirement 6: Lists and hanging indent

**User Story:** As a user, I want list items to wrap neatly under their text and stay aligned from item 9 to item 10, so that long lists read cleanly.

#### Acceptance Criteria

1. WHEN a list item wraps onto more than one line, THE Layout_Engine SHALL start each continuation line at the x position of the first character of the item text (Hanging_Indent).
2. THE Layout_Engine SHALL give every item marker in one list the same width, equal to the width of the widest marker in that list.
3. THE Layout_Engine SHALL right-align numeric item markers within the marker width, so that digits of the same place value line up in a column.
4. THE Layout_Engine SHALL start the text of every item in one list at the same x position.
5. WHEN a list is nested in a list, THE Layout_Engine SHALL indent the nested list by the marker width plus one character cell of the parent list.
6. THE Layout_Engine SHALL calculate the Columns for list item text from the Available_Width after the marker width and the indent.
7. IF the marker width leaves less than one character cell for the item text, THEN THE Layout_Engine SHALL place the item text at a width of one character cell and SHALL add a truncated Layout_Note for the Part.

### Requirement 7: Line breaking

**User Story:** As a user, I want long words to break at sensible points without invented hyphens, so that the text stays accurate.

#### Acceptance Criteria

1. WHEN a line of text exceeds the Columns, THE Layout_Engine SHALL break the line at a space where one fits.
2. WHEN a word is longer than the Columns, THE Layout_Engine SHALL break the word after a punctuation character inside the word where that leaves each piece within the Columns.
3. WHEN a word is longer than the Columns and has no usable punctuation, THE Layout_Engine SHALL break the word at the Columns boundary.
4. THE Layout_Engine SHALL NOT insert any hyphen or other character that is not in the source text when breaking a word.
5. WHEN a line is broken at a space, THE Layout_Engine SHALL NOT place that space at the start of the next line or at the end of the broken line.
6. THE Layout_Engine SHALL NOT break a line inside a numeric value.
7. WHEN text contains an explicit line break, THE Layout_Engine SHALL start a new Row at that position.

### Requirement 8: Styled runs

**User Story:** As a developer, I want bold on single words within a sentence, so that I can emphasize part of a line.

#### Acceptance Criteria

1. THE Layout_Engine SHALL accept a text-bearing Part made of one or more Styled_Runs.
2. WHEN a Styled_Run has the bold style, THE Layout_Engine SHALL mark only the characters of that Styled_Run as bold in the Placed_Items.
3. WHEN a line break falls inside or between Styled_Runs, THE Layout_Engine SHALL preserve the style of every character on both sides of the break.
4. THE Layout_Engine SHALL calculate the character width of bold text and regular text as the same character cell width, so that bold does not change line breaks.
5. THE Plain_Text SHALL contain the text of Styled_Runs without any style markup.

### Requirement 9: Table cell overflow

**User Story:** As a developer, I want extra table cells reported, so that a malformed row is never silently shortened.

#### Acceptance Criteria

1. IF a Table Row has more cells than the Table has Table_Columns, THEN THE Layout_Engine SHALL add an extra-cells Layout_Note that contains the Path of the Row and the number of extra cells.
2. WHEN a Table Row has extra cells, THE Layout_Engine SHALL lay out the cells that correspond to Table_Columns and SHALL leave the extra cells out of the Placed_Items.
3. WHEN a Table Row has fewer cells than the Table has Table_Columns, THE Layout_Engine SHALL fill the missing cells with blank cells and SHALL NOT add a Layout_Note.

### Requirement 10: Images

**User Story:** As a user, I want images that never overflow the paper and keep their physical size on wider paper, so that a logo looks the same on every printer.

#### Acceptance Criteria

1. THE Layout_Engine SHALL place every image with a width no greater than the Available_Width.
2. WHEN an image is wider than the Available_Width, THE Layout_Engine SHALL scale the image down to the Available_Width, keeping its aspect ratio, and SHALL add an image-scaled Layout_Note.
3. WHEN an image declares a physical width in mm, THE Layout_Engine SHALL calculate its width in dots as that width multiplied by Dots_Per_Mm, rounded to the nearest whole dot.
4. WHEN an image does not declare a physical width, THE Layout_Engine SHALL use the declared dot width of the image data as the image width.
5. WHERE an image option requests fill, THE Layout_Engine SHALL set the image width to the Available_Width, keeping its aspect ratio.
6. THE Layout_Engine SHALL place a narrower-than-available image according to its alignment option, with the default of left alignment taken from the Part_Definition.
7. WHEN an image is taller than the Band_Limit, THE Layout_Engine SHALL split the image into Placed_Items that are each no taller than the Band_Limit and together cover the full image height with no gap and no overlap.

### Requirement 11: Page output

**User Story:** As a downstream author, I want the Page to record what each Part produced, the paper length and a plain text version, so that I can render, print, preview and test the result.

#### Acceptance Criteria

1. THE Page SHALL contain a Part_Span for every Part that produced at least one Row, identified by the Path of the Part.
2. THE Part_Spans of Parts that appear in order in the Receipt_Document SHALL appear in the same order in the Page and SHALL NOT overlap.
3. THE Page SHALL contain the total paper length in mm, calculated as the total height of all Rows in dots divided by Dots_Per_Mm, plus the Cutter.
4. THE Page SHALL contain a Plain_Text that has one line for each Row, with each line exactly as wide as the Columns in character cells for the text Rows.
5. THE Layout_Engine SHALL give every Placed_Item integer x, y, width and height values in dots.
6. THE Layout_Engine SHALL give Placed_Items positions that keep their Part_Span Row order from top to bottom.
7. WHEN a Part produces no output, THE Layout_Engine SHALL NOT create a Part_Span for that Part.
8. THE Page SHALL contain the Layout_Report, with an empty list when no Layout_Notes were produced.

### Requirement 12: Length budget

**User Story:** As an operator, I want a receipt to fit a length budget by dropping or shortening the least important parts, so that a receipt never prints longer than allowed.

#### Acceptance Criteria

1. WHEN a Length_Budget is supplied and the total paper length exceeds it, THE Layout_Engine SHALL reduce the Page by changing Parts in ascending Priority order.
2. WHEN a Part with the lowest remaining Priority has Variants, THE Layout_Engine SHALL replace the Part with its next shorter Variant before removing any Part and SHALL add a variant-used Layout_Note.
3. WHEN a Part has no shorter Variant left and the total paper length still exceeds the Length_Budget, THE Layout_Engine SHALL remove that Part and SHALL add a part-removed Layout_Note with its Path.
4. WHEN two Parts have the same Priority, THE Layout_Engine SHALL change the one that appears later in the Receipt_Document first.
5. THE Layout_Engine SHALL try the Variants of all Parts at a given Priority before removing any Part at that Priority.
6. THE Layout_Engine SHALL stop reducing the Page as soon as the total paper length does not exceed the Length_Budget.
7. THE Layout_Engine SHALL NOT remove the last remaining Part of the Receipt_Document.
8. IF the Page still exceeds the Length_Budget when only the last remaining Part is left in its shortest Variant, THEN THE Layout_Engine SHALL return the Page with a budget-exceeded Layout_Note.
9. WHEN no Length_Budget is supplied, THE Layout_Engine SHALL keep every Part and SHALL use the first (full) version of every Part.
10. WHEN the total paper length does not exceed the Length_Budget, THE Layout_Engine SHALL NOT change any Part.
11. WHEN a Part is removed, THE Layout_Engine SHALL recalculate the Part_Spans and the Plain_Text of the Page from the remaining Parts.
12. THE Page produced under a Length_Budget SHALL have a total paper length no greater than the Length_Budget, except where Requirement 12.8 applies.

### Requirement 13: Placement on a wider print head

**User Story:** As an operator, I want a 58 mm layout on an 80 mm head to match the 58 mm layout shifted across, so that the same receipt looks the same on both printers.

#### Acceptance Criteria

1. THE Layout_Engine SHALL calculate the Placement_Offset as half the difference between Print_Head_Width and Paper_Width, rounded down to a whole dot.
2. WHEN the Print_Head_Width is greater than the Paper_Width, THE Layout_Engine SHALL add the Placement_Offset to the x of every Placed_Item.
3. WHEN the Print_Head_Width equals the Paper_Width, THE Layout_Engine SHALL set the Placement_Offset to 0.
4. THE Layout_Engine SHALL NOT change the y, width or height of any Placed_Item, the Part_Spans, the Plain_Text, the total paper length or the Layout_Report because of the Placement_Offset.

### Requirement 14: Layout bounds and separation from printing

**User Story:** As a downstream author, I want layout to be a pure step that cannot fail on valid input, so that I can render or print the Page later without extra checks.

#### Acceptance Criteria

1. THE Layout_Engine SHALL accept any Receipt_Document that the Validator accepts, with any valid Printer_Profile and valid Layout_Options.
2. WHEN the Layout_Engine receives a valid Receipt_Document, a valid Printer_Profile and valid Layout_Options, THE Layout_Engine SHALL return a Page without throwing an exception.
3. THE Layout_Engine SHALL NOT change the Receipt_Document, the Printer_Profile or the Layout_Options it receives.
4. THE Layout_Engine SHALL return the same Page for the same Receipt_Document, Printer_Profile and Layout_Options.
5. THE Layout_Engine SHALL place every Placed_Item inside the horizontal range from the Placement_Offset to the Placement_Offset plus the Content_Width, with x and y not less than 0.
6. THE Layout_Engine SHALL NOT produce printer commands, raster data encoded for a printer, or any output that depends on a particular print protocol.
7. THE Layout_Engine SHALL NOT perform input or output, including network access, file access and device access.
8. IF the Receipt_Document is not valid or the Printer_Profile is not valid, THEN THE Layout_Engine SHALL return a failure result that names the invalid field, without throwing an exception.

### Requirement 15: Correctness properties

**User Story:** As a maintainer, I want layout guarded by property-based tests, so that regressions are caught across arbitrary documents and printers.

#### Acceptance Criteria

1. FOR ALL valid Receipt_Documents and valid Printer_Profiles, THE Layout_Engine SHALL return a Page without throwing (error-condition property).
2. FOR ALL valid Receipt_Documents and valid Printer_Profiles, THE Receipt_Document after layout SHALL be deeply equal to a copy taken before layout (no-mutation property).
3. FOR ALL valid Receipt_Documents and valid Printer_Profiles, every Placed_Item SHALL lie within the Available_Width bounds, with x plus width no greater than the Placement_Offset plus the Content_Width (bounds invariant).
4. FOR ALL text, THE words in the wrapped lines read in order SHALL equal the words in the source text, with no word added, lost or reordered, where a word broken at the Columns boundary or at punctuation is rejoined from its pieces (wrapping-preservation property).
5. FOR ALL text and for all Columns values n and m with n less than or equal to m, THE number of lines at m Columns SHALL be less than or equal to the number of lines at n Columns (monotonicity property).
6. FOR ALL Parts and all Paper_Widths a and b with a less than or equal to b, THE height of the Part at b SHALL be less than or equal to its height at a, unless the layout at a produced a column-dropped or truncated Layout_Note for that Part (metamorphic property).
7. FOR ALL valid Receipt_Documents and all profiles with a 58 mm Paper_Width, THE Page laid out with an 80 mm Print_Head_Width SHALL equal the Page laid out with the Print_Head_Width equal to the Paper_Width, with every Placed_Item x increased by the Placement_Offset and nothing else changed (placement property).
8. FOR ALL Tables and Printer_Profiles, every Table Row SHALL have a width equal to the Available_Width of the Table (table-width invariant).
9. FOR ALL text containing Unsupported_Characters, THE Layout_Report SHALL contain one unsupported-character Layout_Note for each Unsupported_Character, with its correct position (reporting property).
10. FOR ALL text with only supported characters, THE concatenation of the wrapped lines with line-break spaces removed SHALL equal the source text with the same spaces removed (character-preservation property).
11. FOR ALL numeric cells, THE text of the numeric cell in the Page SHALL equal the source text of the cell (number-preservation property).
12. FOR ALL lists with items from 1 to 120, THE x position of the item text SHALL be equal for all items in a list, and the right edge of the item markers SHALL be equal for all items in a list (alignment invariant).
13. FOR ALL images, THE image Placed_Item width SHALL be no greater than the Available_Width, and, without a fill option and where the image fits both paper widths, THE image width in mm SHALL be the same on every Paper_Width (physical-size property).
14. FOR ALL Pages, THE Part_Spans SHALL be ordered and non-overlapping, and the total paper length SHALL equal the total Row height divided by Dots_Per_Mm plus the Cutter (page-consistency property).
15. FOR ALL valid Receipt_Documents with a Length_Budget, THE total paper length SHALL be no greater than the Length_Budget, or the Page SHALL contain exactly one Part and a budget-exceeded Layout_Note, and THE Page SHALL contain at least one Part (budget property).
16. FOR ALL valid Receipt_Documents with a Length_Budget, WHEN a Part was removed, every Part with a lower Priority than the removed Part SHALL have been removed or replaced by its shortest Variant, with no Variants remaining unused on Parts of the same or lower Priority (budget-order property).
17. FOR ALL valid Receipt_Documents and valid Printer_Profiles, laying out twice SHALL produce deeply equal Pages (determinism property).
18. FOR ALL text with only supported characters, THE inserted characters in the wrapped lines SHALL be none, meaning no hyphen or other character is present that is not in the source text (no-invention property).
