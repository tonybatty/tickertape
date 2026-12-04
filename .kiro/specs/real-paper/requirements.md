# Requirements: Real paper, margins, solid text and plates

## Introduction

On Tony's MUNBYN 80 mm printer the knife sits about 15 mm above the print head. The last lines of a receipt are cut off and come out at the top of the next print. Small grey text prints faint and broken. The 58 mm story plates print as a dark smudge. Source: `records/2026-12-03-round-7b.md`, round 7b items 1 and 4. Item 1 is the head and tail of the ESC/POS job. Item 4 is solid text and the 58 mm plates. The on-screen press, the page CSS and the apps' UI are not part of this spec.

## Glossary

- **Head blank**: paper fed before the first printed row of a receipt, 5 mm, 40 dots at 8 dots per mm.
- **Tail feed**: paper fed after the last printed row and before the cut, at least 20 mm, 160 dots.
- **Job tail**: the bytes after the last Band of a receipt. **Job head**: the bytes before the first Band of a receipt.
- **Real printer profile**: `MUNBYN_ITPP047` and `GENERIC_58MM` in `kit/web/src/profile.ts`.
- **Cap height**: the ink rows of a capital "H" at the type size, from `capDots` in `apps/brief/src/receipt/broadsheet/type.ts`. Small capitals count at their scaled height.
- **Text part**: any bitmap made by `typeBitmap`, `drawType` or `drawText`.

## Requirements

### Requirement 1: Blank paper at the start of each receipt

**User story:** A visitor prints a story. The printer starts the paper with a clear strip, so nothing from the last print shows at the top of this one.

1. THE escpos Driver SHALL, for a profile with `escpos.headFeedMm`, write `ESC J n` feeds that add up to `headFeedMm` times `dotsPerMm` dots straight before the first Band of each receipt.
2. THE real printer profiles SHALL set `headFeedMm` to 5, which is 40 dots at 8 dots per mm.
3. A profile without `headFeedMm` SHALL write no head feed, so the bytes of every other profile are unchanged.

### Requirement 2: A feed before the cut, so the cut lands below the whole receipt

**User story:** A visitor tears off a story. The knife cuts below the last line, not through it.

1. THE escpos Driver SHALL, for a profile with `escpos.tailFeedMm` and a cutter, write `ESC J n` feeds that add up to `tailFeedMm` times `dotsPerMm` dots after the last Band of each receipt, and then the cut command `GS V 0` (full) or `GS V 1` (partial) the Driver writes today. The kit has one way to cut and it stays that one way. No other cut command is added.
2. THE real printer profiles SHALL set `tailFeedMm` to 20, which is 160 dots.
3. A profile without `tailFeedMm` SHALL write no tail feed.
4. WHEN a profile has no cutter, THE Driver SHALL write the Tear_Line and the feed it writes today, and `tailFeedMm` SHALL NOT add to it.
5. THE tail feed SHALL be the same for 58 mm (384 dots) and 80 mm (576 dots) paper.

### Requirement 3: The decoder reads the head and the tail

1. THE escpos decoder SHALL accept a feed before the first Band of a receipt and a feed straight before a cut.
2. THE decoded Bitmap SHALL hold the printed rows only, never the head or tail feed, so a receipt on the screen press is the same Bitmap as before.
3. THE decoder SHALL report the head feed and the tail feed in dots on the decoded receipt as `headFeedDots` and `feedDots`.

### Requirement 4: Text is solid black

**User story:** A visitor reads the riddle on a real printer. Every letter is solid black dots, never faint or broken grey.

1. THE type drawing SHALL turn each dot on or off with one coverage threshold and no dither, no error spreading and no ordered pattern.
2. FOR text below `SMALL_TYPE_EM` dots em height, THE type drawing SHALL use the threshold `SMALL_TYPE_COVERAGE` (0.35) for the serif faces when the caller does not give one, so hairlines of a thin face do not drop out. Larger type keeps 0.5.
3. FOR every Text part, THE bitmap SHALL equal its own re-thresholding: drawing the same text again with the same options SHALL give the same dots, and every dot SHALL be 0 or 1.
4. Pictures and engravings SHALL keep their dithers and line screens.

### Requirement 5: Small type is at least 9 dots tall

1. THE type drawing SHALL raise any size whose cap height would be under `MIN_CAP_DOTS` (9) to the smallest size whose cap height is 9 dots or more. Measuring and drawing use the same raised size, so a wrapped line is as wide as it is measured.
2. EVERY text line of the Morning Paper and the Daily Haunt, and of the Story dispenser's receipts, SHALL have a cap height of 9 dots or more, at 80 mm (576 dots) and 58 mm (384 dots).
3. THE rule is the cap rule, not the x-height rule. An x-height of 9 dots needs an em of about 20 dots for the serif. That would grow every credit and body line and move the page breaks the budget and ink tests pin.

### Requirement 6: 58 mm plates are lighter and more open

**User story:** A visitor prints a story on 58 mm paper. The picture reads as a picture, not a dark smudge.

1. THE plate maker SHALL take a `period` and a base `lighten` for the 58 mm plates: `PLATE_58_PERIOD` (7 dots) and `PLATE_58_LIGHTEN` (2 steps). The 80 mm plates SHALL be made as before, byte for byte.
2. EVERY committed 58 mm plate SHALL have an ink share of at most `MAX_INK_SHARE_58` (0.26). The 80 mm limit stays 0.35.
3. THE committed 58 mm plates SHALL be reproducible: `pnpm stories:pictures` writes the same files.
4. THE 58 mm plates SHALL keep light and dark: the existing contrast, near-black and 2 mm band limits still pass.

### Requirement 7: The screen is unchanged

1. THE head blank and the tail feed SHALL be bytes in the job. THE Bitmap that the screen press draws SHALL be the same as before for the same document.

## Roadmap answers

| Round 7b answer | Requirement |
| --- | --- |
| About 5 mm of blank paper at the start | 1.1, 1.2 |
| After the last line, feed at least 20 mm, or the feed-then-cut command | 2.1, 2.2 |
| The cut lands below the whole receipt at 58 and 80 mm | 2.5 |
| Print all text in solid black, never dithered grey | 4.1 to 4.3 |
| Small type at least 9 dots tall | 5.1, 5.2 |
| Plates at 58 mm lighter and more open, 80 mm unchanged | 6.1 to 6.4 |
| Screen receipts unchanged | 3.2, 7.1 |
