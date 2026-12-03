# Bugfix Requirements: The old style 1 reads as an I in small capital labels

## Introduction

The Story dispenser's receipt sets "A 1 minute read" in small capitals of the serif (IM Fell English). IM Fell has only old style figures. Its "1" is a short stroke with serifs at x-height, which in a row of small capitals is the same shape as a small capital "I", so the label reads "A I MINUTE READ". The same face draws every small capital label, so the running heads ("Page 1", "Page 11") have the same fault, and any future label with a digit would too.

## Current behaviour

- `typeBitmap`, `drawType` and `measureType` in `kit/core/src/raster/type/typeface.ts`, with `smallCaps: true` on `serif` or `serif-italic`, draw digits with the face's own old style figures.

## Expected behaviour

1. WHEN text is set with `smallCaps` in `serif` or `serif-italic`, THE kit SHALL draw each digit 0 to 9 as a lining figure from `headline-sturdy` (Fjalla One, licence in `kit/core/src/raster/type/fonts/fjalla-one/OFL.txt`).
2. A lining figure SHALL stand as tall as a small capital of the face at that size, within one dot.
3. Letters in small capitals, digits outside small capitals, and every other face SHALL be drawn as before.

## Unchanged behaviour

- Reading text, sun and moon times, dates in italic lines: they are not small capitals and keep the old style figures, which suit running text.
- Widths and positions of every line with no digit in small capitals.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1, 2 | `kit/core/test/raster/lining-figures.unit.test.ts` (Property 1) |
| 3 | `kit/core/test/raster/lining-figures.unit.test.ts` (Property 2), the kit and app golden tests |
