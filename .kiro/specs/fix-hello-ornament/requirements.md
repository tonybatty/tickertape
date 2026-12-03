# Bugfix Requirements: The ornament on the site's first receipt is garbled

## Introduction

The site's first (hello) receipt is made in the Halloween skin. Its last row is the `ornament` Part. The Halloween skin's ornament motif is `}x{`. In the 12 dot pixel face the braces and the x run together, and the row reads as a chain of noise at 58 mm. The row also starts and ends in the middle of the motif.

## Current behaviour

- The ornament row of the hello receipt at 58 mm is `}x{}x{}x{...`, drawn in the pixel face. It is hard to read as a decoration.

## Expected behaviour

1. The Halloween ornament motif is `/^\`, the same three marks the Halloween masthead already prints cleanly along its top row.
2. A full ornament still fills `floor(columns / 3)` repeats, centred to within one cell, at every paper width.
3. The Everyday motif `~*~` is unchanged.

## Unchanged behaviour

- Every other Mark of both skins, and the width rules of the ornament (short, full).
- The text of the hello receipt.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1 | `kit/core/test/components/ornament.test.ts` ("uses the Halloween motif") |
| 2 | `kit/core/test/components/ornament.test.ts` (repeat and centre, Halloween) |
| 3 | `kit/core/test/components/ornament.test.ts` (existing Everyday test) |
