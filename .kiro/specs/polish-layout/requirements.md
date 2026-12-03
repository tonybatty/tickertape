# Requirements: Layout polish

## Introduction

The judges mostly watch the demo video, filmed at 1920 by 1080 (phones at 390 wide). Five layout faults show on it: news headlines that rival the name plate, cream strips beside the Daily Haunt, a Story dispenser that is a small card in empty space, an empty black bar over its buttons, and a Daily Haunt switch that does not read as a switch. Source: `records/2026-12-03-polish.md`, Group 3. The press feeding from the last round (`press-feeding`) does not change.

## Glossary

- **Name plate**: the blackletter title at the top of the Morning Paper or the Daily Haunt receipt, set by `namePlate` in `apps/brief/src/receipt/broadsheet/pictures.ts`.
- **Cap height**: the height in dots of the capital "H" at a size, from `capDots` in `apps/brief/src/receipt/broadsheet/type.ts`.
- **Slot**: the dark bar `.slot` at the top of the Story dispenser's Dock.
- **Scene**: the waiting state of the Story dispenser, before a shelf is picked.

## Requirements

### Requirement 1: The name plate is the largest lettering

**User story:** A judge looking at the receipt sees the title first, not a news headline.

1. THE cap height of every news headline SHALL be less than the cap height of the name plate, in the Morning Paper and the Daily Haunt, at 80 mm and 58 mm.
2. EVERY news headline SHALL be at most two lines.
3. THE lead headline SHALL be at least as large as the other headlines.
4. THE italic line under each headline, the 35 cm length and the ink limit SHALL NOT change.

### Requirement 2: The Daily Haunt's dark fills the window

1. WHILE the Daily Haunt is on, THE background of `html`, `body` and the desk SHALL be the Haunt's dark colour, at any window width.
2. THE colour at the left and right edges of the window SHALL equal the colour at the middle of the desk, at 1920 by 1080, 1366 by 768, 390 wide and 2560 by 1080.
3. WHILE the Daily Haunt is off, THE desk colour SHALL be the cream it was.

### Requirement 3: The Story dispenser is a scene at 1920 wide

1. WHILE the window is 1600 px wide or more, THE Machine and its heading SHALL be wider than 1200 px at 1920 wide, and the Dock SHALL have the same width.
2. WHILE no shelf is picked, THE Machine SHALL show the press, a plain waiting slip, and three shelf blocks (1, 3 and 5 minutes) on a plank, across the width. The blocks are decoration and are hidden from screen readers.
3. THE cover area, the Dock buttons and the feed SHALL work as before.
4. AT 1366 by 768 and at 390 wide THE page SHALL NOT scroll sideways, and every button SHALL be at least 44 px high and wide and in view. On 390 wide the shelf blocks SHALL NOT show.

### Requirement 4: No empty black bar

1. WHEN the Slot has nothing in it, THE Slot SHALL take no room (height 0).
2. WHEN the Slot holds text, THE Slot SHALL show.

### Requirement 5: The Daily Haunt switch reads as a switch

1. THE control SHALL stay an `input` with `role="switch"` that answers Space and Enter.
2. THE track SHALL be at least 7 rem wide and 3.5 rem high, with a knob, and SHALL show the word ON or OFF.
3. THE words SHALL have a contrast of at least 4.5 to 1 against the track, in the on state and the off state.
4. THE focused switch SHALL have a visible outline of at least 3 px.
5. WHILE the device asks for reduced motion, THE switch SHALL NOT animate.

### Requirement 6: Nothing else moves

1. THE page SHALL NOT scroll sideways at 1920, 1366 or 390 wide.
2. THE feed speed and the feed height logic SHALL NOT change.

## Source table

| Request item | Requirement |
| --- | --- |
| 1. News headlines smaller, two lines, plate largest | 1.1, 1.2, 1.3, 1.4 |
| 2. Haunt dark fills the window | 2.1, 2.2, 2.3 |
| 3. Dispenser a designed scene at 1920 | 3.1, 3.2, 3.3, 3.4 |
| 4. Empty black bar hidden | 4.1, 4.2 |
| 5. Larger Daily Haunt switch | 5.1 to 5.5 |
| Keep the press feeding | 6.2 |
