# Requirements Document

## Introduction

This spec is a design pass on the Story dispenser (`apps/stories`). It adds no feature. It looks at the app as a first-time visitor sees it, in a real browser, and fixes what looks wrong in `apps/stories/` only (styles, layout, text). The source of "right" is Tony's Stage 5 layout answers in `.kiro/steering/roadmap.md`.

Conventions:

- A Shot is one PNG of the built app, taken by `apps/stories/scripts/design-shots.ts` with headless Chromium.
- The four Views are `laptop-first`, `laptop-printed`, `phone-first` and `phone-printed`. Laptop is 1366 by 768. Phone is 390 by 844. First is the page just after load. Printed is the page after one story has been printed from the shelf button for 5 minutes and the feed and tear-off have ended.
- A Round is one cycle: take the Shots (before), list what is wrong, fix, take the Shots again (after). There are three Rounds. The after Shots of Round N are the before Shots of Round N+1.
- Wrong means any of: parts that overlap; content that overflows its box or the screen sideways; cramped or unstyled parts (a browser default look next to the Halloween look); anything a first-time visitor would stumble on; anything that does not match the Stage 5 layout answers.

## Glossary

- **Machine**: the one column that holds the printer slot, the paper and the buttons.
- **Dock**: the slot, the dark tales switch and the three shelf buttons, fixed at the bottom of the screen.
- **Record**: `records/2026-12-02-design-pass-stories.md`.
- **Picture_Folder**: `records/design-pass/stories/`.

## Requirements

### Requirement 1: Take the pictures

**User Story:** As Tony, I want pictures of the real app at both sizes, so that I can judge it by eye.

#### Acceptance Criteria

1. THE script `apps/stories/scripts/design-shots.ts` SHALL build the app, serve the build with `vite preview` on `127.0.0.1`, and take the four Views with Playwright headless Chromium.
2. THE script SHALL use fixed settings so that two runs on the same code give the same pictures: a fixed random source, a fixed date, and a clean browser storage.
3. WHEN a Shot is taken for Round N, THE script SHALL write it to the Picture_Folder as `round<N>-<laptop|phone>-<first|printed>-<before|after>.png`.
4. THE script SHALL block every request to a host other than `127.0.0.1`, and SHALL fail if one is made.
5. THE script SHALL wait until the feed and tear-off have ended before it takes a printed Shot.

### Requirement 2: Look at the pictures

**User Story:** As Tony, I want the worker to open each picture and say what is wrong, so that the fixes come from what is on screen.

#### Acceptance Criteria

1. IN each Round, THE worker SHALL open every before Shot and list what is wrong in the Record.
2. WHEN something is wrong, THE worker SHALL fix it in `apps/stories/` and take the Shots again.
3. THE Record SHALL name, for each Round, what was wrong, what changed, and the before and after picture names.

### Requirement 3: Match Tony's layout

**User Story:** As Tony, I want the app to look like the layout I picked.

#### Acceptance Criteria

1. THE app SHALL show one column, the Machine, with the printer slot at the Dock and the story's receipt as the page.
2. WHEN a story has been printed, THE page SHALL show the top of the story in view, and the visitor SHALL read down by scrolling as normal.
3. THE Dock (slot and three buttons) SHALL stay fixed at the bottom of the screen at both sizes, and SHALL NOT cover the text of the story at the end of the page.
4. ON a laptop, THE Machine SHALL sit centred at a sensible width, with the Halloween look around it, and SHALL NOT look like a phone screen on an empty page.
5. THE app SHALL keep the hidden text copy of the receipt for screen readers.

### Requirement 4: Nothing overlaps, overflows or looks unstyled

**User Story:** As a first-time visitor, I want every part to be readable and tappable.

#### Acceptance Criteria

1. AT 390 and 1366 pixels wide, THE page SHALL have no sideways scroll, in the first and printed Views.
2. THE Dock SHALL NOT overlap the heading, the intro, or the first lines of the paper in the first View at either size.
3. EVERY button SHALL be at least 44 by 44 pixels, and every control SHALL have a visible label.
4. EVERY element SHALL use the Halloween look (the page, the paper area, the settings, the notices). No element shall show a default browser look next to it.
5. A first-time visitor SHALL see what to do without scrolling: the heading, the intro sentence, and the three shelf buttons.

### Requirement 5: Change only what the pass is for

**User Story:** As Tony, I want the pass to touch the app and nothing else.

#### Acceptance Criteria

1. THE pass SHALL change files only in `apps/stories/`, in `.kiro/specs/design-pass-stories/`, and in `records/`.
2. THE pass SHALL NOT change kit code, except to fix a bug, and a bug fix SHALL come with a test that fails on the old code.
3. THE pass SHALL NOT add a feature that is not in the roadmap.
4. THE pass SHALL NOT weaken, skip or delete a test, and every browser test SHALL still pass.
5. THE pass SHALL NOT change the drop cap of the receipt, which is kit code. IF the drop cap looks wrong, THEN THE Record SHALL describe it as a question for Tony.
6. ALL screen text changed in the pass SHALL follow `.kiro/steering/writing-style.md`.

### Requirement 6: Three rounds and a record

#### Acceptance Criteria

1. THE pass SHALL run three Rounds, even when Round 2 or 3 finds little. A Round that finds nothing wrong says so in the Record.
2. THE Record SHALL end with what is left for Tony.

## Traceability

| Roadmap answer (Stage 5 layout) | Requirement |
| --- | --- |
| The machine, one column, receipt out of a slot | 3.1 |
| Reading comes first, top of the story in view | 3.2 |
| Slot and three buttons fixed at the bottom | 3.3 |
| Laptop: centred at a sensible width, Halloween look around it | 3.4 |
| Hidden text copy stays | 3.5 |
| A first-time visitor sees what to do | 4.5 |
