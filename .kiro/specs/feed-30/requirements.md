# Requirements: 30 mm of feed before the cut

## Introduction

This spec amends Requirement 2 of `.kiro/specs/real-paper/` (a feed before the cut, so the cut lands below the whole receipt). On Tony's MUNBYN 80 mm printer the end of the Morning Paper still came out cut off: the last to-do stub ("PHONE THE DENTIST") printed at the top of the next receipt, above the next masthead. The 20 mm feed of round 7b (`records/2026-12-03-round-7b.md`) is not enough to clear the knife. Every other word of real-paper stays as it is. The on-screen printer is not part of this spec.

## Amended requirement

Requirement 2.2 of real-paper reads "THE real printer profiles SHALL set `tailFeedMm` to 20, which is 160 dots." It now reads as Requirement 1.1 below. Requirement 2.5 and the Glossary line "Tail feed: at least 20 mm, 160 dots" are amended the same way (30 mm, 240 dots). Requirements 2.1, 2.3 and 2.4 and the head feed of 5 mm are unchanged.

## Requirements

### Requirement 1: 30 mm before the cut

**User story:** A visitor prints the Morning Paper on the MUNBYN. The last to-do stub comes out whole, below the knife, and the next print starts clean.

1. THE real printer profiles `MUNBYN_ITPP047` and `GENERIC_58MM` in `kit/web/src/profile.ts` SHALL set `tailFeedMm` to 30, which is 240 dots at 8 dots per mm, and keep `headFeedMm` at 5.
2. THE escpos Driver SHALL write the tail feed as `ESC J n` steps of at most 255 dots that add up to `tailFeedMm` times `dotsPerMm`.
3. THE tail feed SHALL be the same for 58 mm (384 dots) and 80 mm (576 dots) paper.

### Requirement 2: Every real print path ends the same way

1. FOR the Morning Paper, the Story dispenser and the hello receipt of the site, on a known MUNBYN, on a printer set up through the "Which paper is in your printer?" question at 58 mm and at 80 mm, and with `print=now`, THE bytes sent to the fake USB transport SHALL end with the last printed raster line, then feeds that add up to at least 240 dots, then exactly one cut `GS V 0`.
2. NOTHING SHALL be printed after that cut, and the only cut inside the receipt SHALL be the partial cut `GS V 66 0` between stubs.
3. FOR the longest Morning Paper (every section on, 45 cm, several to-dos), THE last ink rows of the decoded bitmap SHALL lie inside the last picture of the page, which is the foot to-do stub.

### Requirement 3: The screen is unchanged

1. THE on-screen printer SHALL draw the same bitmap as before for the same document. The feed is bytes in the job only (real-paper, Requirement 7).

## Roadmap answers

| Tony's report | Requirement |
| --- | --- |
| The last to-do stub is cut off and comes out above the next masthead | 1.1, 2.1, 2.3 |
| Feed 30 mm before the cut, split so no step passes 255 dots | 1.1, 1.2 |
| Every page and every printer path | 2.1, 2.2 |
| The on-screen printer does not change | 3.1 |
