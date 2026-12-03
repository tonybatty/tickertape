# Requirements Document: Press on screen

## Introduction

The shared on-screen printer is the `ScreenPrinter` Control in `kit/web/src/vue/ScreenPrinter.ts`. The Morning Paper (`apps/brief`), the Story dispenser (`apps/stories`) and the site (`site`) all draw their receipt in it. Today it has no look of its own: each page styles it. This spec gives it one look, a cast-iron press on newsprint, from one stylesheet that ships with the kit. The public API stays as it is. Night 2 request, Job 6.

## Glossary

- **Press**: the root element of the Control, class `tt-press`, with the Control's old class `tt-screen-printer` kept.
- **Proof**: the paper in the Press, the element with class `tt-paper`. It holds the receipt canvases.
- **Lamp**: the lit label on the Press. It reads PRINTING while a job draws or sends, and READY at every other time.
- **Haunt**: the Daily Haunt. When it is on, the Press sits in a dark room.
- **Room**: the area around the Press that the Press stylesheet paints.
- **Stylesheet**: `kit/web/src/press.css`, exported as `@tickertape/web/press.css`.

## Requirements

### Requirement 1: The press

**User Story:** As a visitor, I want the printer to look like a real machine, so that the paper coming out of it feels earned.

1. THE Stylesheet SHALL draw the Press as a cast-iron body on a newsprint Room, with CSS only: no image, no font file and no network request.
2. THE Proof SHALL come out of the Press like a proof lifted off the bed: it rises into place when a job starts.
3. THE Control SHALL show the Lamp inside the Press with the text PRINTING while the job is drawing or sending, and READY otherwise.
4. THE Lamp text SHALL be real text, not a picture, so a screen reader reads it. It SHALL carry no `role="status"`, because the site test for the hello paper allows no live region inside it and the PrinterStatus line already announces the job.

### Requirement 2: The paper

1. THE Proof SHALL be off-white thermal paper with a margin of at least 0.75rem on each side of the receipt.
2. THE Proof SHALL never be wider than its Room, at any window width down to 320 px.

### Requirement 3: The Daily Haunt

1. WHEN the Control is given `haunt` true, THE Room SHALL be dark.
2. WHILE the Room is dark, THE Press SHALL stay visible: its body and Lamp SHALL be lighter than the Room, and a light falls on it.
3. WHEN `haunt` is absent or false, THE Room SHALL be newsprint.

### Requirement 4: Reduced motion

1. WHILE the visitor prefers reduced motion, THE Stylesheet SHALL move nothing: no animation and no transition.
2. THE Stylesheet SHALL keep every animation and transition inside `@media (prefers-reduced-motion: no-preference)`.

### Requirement 5: Contrast

1. THE text in the Press SHALL be 4.5 to 1 or better against its background: the Lamp text on the Lamp plate, in both states, and the Room's text on the Room, in both rooms.

### Requirement 6: Phone width

1. AT a window 320 px wide, THE page SHALL not scroll sideways because of the Press, for a receipt on 58 mm paper and on 80 mm paper.
2. THE Press SHALL not rely on a scrolling window inside the page.

### Requirement 7: Stable API

1. THE Control SHALL keep its props, its emitted events and its first child, the Proof with its click handler.
2. THE Control SHALL add two optional props only: `job` (a `JobState`, absent means READY) and `haunt` (a boolean, absent means false).
3. THE Control SHALL keep the hidden text copy for screen readers and the tear buttons.
4. THE Morning Paper, the Story dispenser and the site SHALL each import the Stylesheet once. The Morning Paper SHALL pass `job` and `haunt`. The Story dispenser and the site SHALL pass `job`.

### Requirement 8: Typefaces

1. THE Stylesheet SHALL use only the system serif stack and the system sans stack. It SHALL add no typeface, so it needs no licence file.

### Requirement 9: Limits

1. THE change SHALL not touch the core, a receipt, a story or a test's expectation. No test is weakened.

## Traceability

| Night 2 request | Requirement |
| --- | --- |
| Cast-iron press on newsprint | 1.1 |
| Paper rises out of it like a proof | 1.2 |
| Lamp reading PRINTING then READY | 1.3, 1.4 |
| Off-white thermal paper with margins | 2.1 |
| Daily Haunt: room dark, press visible | 3.1, 3.2, 3.3 |
| Used in both apps and on the site | 7.4 |
| Reduced motion: no moving parts | 4.1, 4.2 |
| Contrast test passes | 5.1 |
| No sideways scroll on a phone | 2.2, 6.1, 6.2 |
| Public API stable | 7.1, 7.2, 7.3 |
| No external fonts without licence | 8.1 |
