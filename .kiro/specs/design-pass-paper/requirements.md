# Requirements Document

## Introduction

A design pass on the Morning Paper (`apps/brief`). Pictures of the app are taken in a real headless browser, looked at, and what looks wrong is fixed. It is done in three rounds. It adds no feature and changes no kit code unless a bug is found, and then only with a test.

The pictures are taken at two sizes, a laptop (1366 by 768) and a phone (390 by 844), at two moments: first load, and after Print. Each round has a "before" set (taken before its fixes) and an "after" set (taken after them). The "after" set of one round is the "before" set of the next, but both files are kept.

Tony's layout answers are in `.kiro/steering/roadmap.md`, Stage 8: the desk, with the form on the left and the same screen printer as the Story dispenser on the right; a finished London paper at first visit with two example to-dos and one sentence; Print visible without scrolling and fixed at the bottom on a phone; the place always named; "Fits" showing each part as full, shortened or left out.

## Glossary

- **Shot**: one PNG taken by `apps/brief/scripts/design-shots.ts`.
- **Round**: one cycle of take Shots, look at them, list what is wrong, fix, take Shots again.
- **Dispenser look**: the screen printer of the Story dispenser (`apps/stories/src/style.css`, `apps/stories/src/ui/dock.ts`): the dark page, the machine colour, the accent colour, the slot, and the white paper at the width the kit draws it.
- **Wrong**: anything listed in Requirement 3.

## Requirements

### Requirement 1: The Shots

**User Story:** As Tony, I want pictures of the app at both sizes, so that I can see it without running it.

#### Acceptance Criteria

1. THE script `apps/brief/scripts/design-shots.ts` SHALL build the app, serve it with `vite preview` on 127.0.0.1, open it in headless Chromium and write four Shots for a round and a phase: laptop first, laptop printed, phone first, phone printed.
2. THE Shots SHALL be named `round<N>-<laptop|phone>-<first|printed>-<before|after>.png` and kept in `records/design-pass/paper/`.
3. WHEN the page asks for weather or news, THE script SHALL answer from the fixtures in `apps/brief/test/fixtures/`, and SHALL refuse every other host.
4. THE laptop size SHALL be 1366 by 768 at one device pixel to each CSS pixel, and the phone size 390 by 844 at two, as a real phone has.

### Requirement 2: Three rounds

**User Story:** As Tony, I want each screen looked at more than once, so that a fix that breaks something else is seen.

#### Acceptance Criteria

1. THE pass SHALL have three rounds, each with before and after Shots for all four views.
2. THE record `records/2026-12-02-design-pass-paper.md` SHALL say, for each round, what was wrong, what was changed and which Shots show it.

### Requirement 3: What counts as wrong

**User Story:** As a first-time visitor, I want the page to make sense at once, so that I can print a paper without help.

#### Acceptance Criteria

1. THE page SHALL have no horizontal scroll at 390 and at 1366 wide.
2. THE paper on the screen printer SHALL be shown whole across its width, with no text cut at its right edge, at both sizes.
3. NO control SHALL overflow or be cut off at either size.
4. THE form controls SHALL be styled, and not left as the browser default.
5. THE first-load Shot SHALL show a finished London paper, two example to-dos and one sentence saying what the page is.
6. THE Print button SHALL be inside the first screen on both sizes, and on the phone SHALL stay fixed at the bottom.
7. THE place SHALL be named on the screen at first load.
8. (Superseded in round 7, group G: the "What fits on the paper" list is removed. See `machine-paper` requirement 10.)
9. A first-time visitor SHALL not meet anything that needs explaining: text that is clipped, a control with no label, or two parts that overlap.

### Requirement 4: The same machine as the dispenser

**User Story:** As Tony, I want both apps to look like the same machine.

#### Acceptance Criteria

1. THE screen printer in `apps/brief` SHALL use the same colours, the same slot shape and the same white paper as the Dispenser look, read from `apps/stories/src/`.
2. THE spec SHALL not edit `apps/stories`.

### Requirement 5: Rules of the pass

#### Acceptance Criteria

1. THE pass SHALL change only `apps/brief` (styles, layout, text), and kit code only to fix a bug with a test.
2. THE pass SHALL add no feature that is not in the roadmap.
3. THE pass SHALL weaken no test, and every browser test SHALL keep passing.
4. SCREEN text SHALL follow `.kiro/steering/writing-style.md`.

## Roadmap answers

| Roadmap answer (Stage 8 layout) | Requirement |
| --- | --- |
| The desk: form left, same screen printer right | 4.1, 3.2 |
| Phone: paper below the form | 3.1, 3.3 |
| Finished London paper, two to-dos, one sentence at first visit | 3.5 |
| Print visible without scrolling; fixed at the bottom on a phone | 3.6 |
| The place is always named | 3.7 |
| Fits shows full, shortened or left out | 3.8 |
