# Requirements: Receipt type and engraving

## Introduction

The new Morning Paper and the Daily Haunt need real typefaces and pictures made of printed lines. This spec adds both to the kit and nothing more. It is part 4a of Job 4 of night 2 (`records/2026-12-03-night-build-2.md`). Parts 4b (the Morning Paper) and 4c (the story receipt) use it later and are not touched here.

The roadmap file has no answers for this stage, so the source of the requirements is Job 4 of Tony's night 2 request. The table at the end lists each answer and the requirement that meets it.

## Glossary

- **Face**: a typeface the kit can draw as dots, named by a Face id.
- **Outline data**: the glyph outlines of a Face as plain data in `kit/core/src/raster/type/outlines.generated.ts`.
- **Engraving**: a drawing made only of one-dot lines.
- **Box**: `{ width, height, seed? }` in dots. An engraving function returns a Bitmap of exactly that size.
- **Ink limit**: no more than 35 percent of the dots are ink, and no near-solid band (more than 85 percent ink over 8 rows) runs 20 mm (160 dots) or longer. The same rule as the story plates.
- **Plate width**: 544 dots on 80 mm paper and 352 dots on 58 mm paper.

## Requirements

### Requirement 1: Typefaces

**User story:** As the author of a receipt, I want a blackletter, a tall narrow headline face, an old style serif and small capitals, so that a receipt can look like an old newspaper.

#### Acceptance criteria

1. THE kit SHALL provide the Faces `blackletter`, `blackletter-heavy`, `headline`, `headline-sturdy`, `serif` and `serif-italic`.
2. EACH font behind a Face SHALL be under the SIL Open Font License 1.1, and the font file and its licence text SHALL be in `kit/core/src/raster/type/fonts/<font>/`.
3. THE `serif` Face with the option `smallCaps` SHALL draw lower case letters as capitals at 0.8 of the size.
4. THE `headline-sturdy` Face SHALL keep every figure and every capital apart as a different shape at a cap height below 12 dots.
5. EACH Face SHALL have a glyph for every printable ASCII character.
6. WHEN a character has no glyph in the Face, THE drawing function SHALL return an `unsupported-glyph` error and draw nothing.
7. THE `NOTICE` file SHALL name each font, its copyright line and the licence.

### Requirement 2: Drawing type as dots

**User story:** As the author of a receipt, I want the faces drawn into the receipt picture, so that they print exactly as I see them.

#### Acceptance criteria

1. THE kit SHALL export `typeBitmap`, `drawType`, `measureType`, `fitTypeSize` and `typeSupports`.
2. THE drawing SHALL give one bit per dot with no grey, and the same call SHALL always give the same dots.
3. WHEN a size is not a whole number of 1 or more, THE function SHALL return an `invalid-scale` error.
4. WHEN ink falls outside the target Bitmap, THE function SHALL clip it and not fail.
5. THE function `fitTypeSize` SHALL return the biggest size in a range at which the text fits a width, or `undefined`.

### Requirement 3: Engravings

**User story:** As the author of a receipt, I want weather and sky pictures made of lines, so that they print light and never grey.

#### Acceptance criteria

1. THE kit SHALL export `engraveFog`, `engraveRain`, `engraveCloud`, `engraveSun`, `engraveNightSky`, `engraveSunrise` and `engraveSunset`, each taking a Box.
2. EACH engraving SHALL return a Bitmap of exactly the Box size, with ink, and the same Box and seed SHALL give the same dots.
3. EACH engraving SHALL meet the ink limit at 544 and at 352 dots wide, and in a box of 96 by 72 dots.
4. THE function `pictureOf` SHALL turn a Bitmap into an `image` Part whose printed dots on the 80 mm and 58 mm profiles are exactly the dots drawn.
5. THE module SHALL have no clock, no `Math.random` and no DOM.

### Requirement 4: Haunt engravings

**User story:** As the author of the Daily Haunt, I want haunted pictures made of lines, so that the heavy look still prints light.

#### Acceptance criteria

1. THE kit SHALL export `engraveOmens` with the kinds in `OMEN_KINDS` (`raven`, `comet`, `candle`, `storm`), and `engraveCockcrow`, `engraveBat`, `engraveMoon`, `engraveGraveyard`, `engraveOrnament` and `engraveCoffinBox`.
2. THE function `engraveCoffinBox` SHALL draw a cross inside the coffin when `checked` is true.
3. EACH of these SHALL meet criteria 3.2 and 3.3 and print as in 3.4.
4. NO shape SHALL be solid. A shape is an outline with lines at least 3 dots apart inside it.

### Requirement 5: Lettering

**User story:** As the author of a receipt, I want big letters and shapes as outlines filled with lines, so that they are never solid black.

#### Acceptance criteria

1. THE function `engraveLettering` SHALL draw text in any Face as outlined letters filled with lines, and return the Bitmap and its baseline row.
2. THE function `engraveShape` SHALL draw any polygons as an outline filled with lines.
3. THE function `fitLettering` SHALL return the biggest size in a range at which the lettering is no wider than a given width and meets the ink limit, so that a name plate can be made smaller until it passes.
4. WHEN no size in the range fits, `fitLettering` SHALL return an error that says so.

### Requirement 6: The ink limit

**User story:** As the author of a receipt, I want to check a drawing against the ink limit, so that I never print a heavy block.

#### Acceptance criteria

1. THE function `inkReport` SHALL return the share of ink, the start of the first near-solid band if there is one, and whether the drawing is within the limit.
2. A solid bar 20 mm long and 8 dots tall SHALL be reported as over the limit.

### Requirement 7: Nothing else changes

**User story:** As the owner of the existing receipts, I want them to print as before.

#### Acceptance criteria

1. THE existing exports, `render`, `drawText`, the body and small faces and every golden image SHALL be unchanged.
2. THE Morning Paper and the story receipt SHALL not be restyled by this spec.
3. THE kit documentation SHALL list every new function in `kit/core/docs/type-and-engraving.md`, with the Face table, the ink limit and the licences.
4. THE tests SHALL use no network and no gallery.

## Roadmap answers

| Tony's answer (night 2, Job 4) | Requirement |
| --- | --- |
| Blackletter for name plates, heavier for the Daily Haunt | 1.1 |
| Tall narrow face for headlines and big numbers | 1.1 |
| Old style serif for reading text | 1.1 |
| Small capitals for labels | 1.3 |
| Every face has a licence that allows shipping it, with its file in the repo | 1.2, 1.7 |
| Fine serifs break up below about 12 dots, so use the plainer face for very small figures | 1.4 |
| The whole receipt is drawn as dots and sent as one picture | 2.1, 2.2, 3.4 |
| Weather and sky are engravings made of printed lines, never grey: fog, rain, cloud, sun, night sky with moon, sunrise, sunset | 3.1 to 3.4 |
| Weather becomes omens, sunrise becomes cockcrow, to-do boxes become little coffins, bat and moon, graveyard, printer's ornament | 4.1, 4.2 |
| Big letters and pictures are outlines filled with engraving lines, never solid black | 4.4, 5.1, 5.2 |
| If the name plate goes over the ink limit, make its headline smaller until it passes | 5.3, 5.4, 2.5 |
| Black dots only, inside the ink limit, at 80 mm and 58 mm | 3.3, 3.4, 6.1, 6.2 |
