# Requirements: The printer is a desktop thermal receipt printer

The on-screen printer is drawn as a small desktop receipt printer seen from the front and slightly above, on all three pages (ROUND7-REQUEST.md, group A, items 1 to 8 and 12). This spec amends machine-printer, press-on-screen and press-slot where they describe the flat bar. Items 9 to 11 are missing from the request and are not built. Nothing here changes a receipt document or what prints on real paper.

## Requirements

### 1. The body

1. THE body SHALL be a rounded block, the paper width plus 96 px wide (672 px for 576 dots, 480 px for 384 dots) and 150 px tall.
2. ON a phone (viewport 600 px wide or less) THE body SHALL be the column width and 112 px tall, and every part below SHALL be scaled to match (`--tt-u` is 112 / 150 of a pixel).
3. THE body SHALL stand on the desk with a soft layered shadow wider than the body.

### 2. The lid and the front face

1. THE top 30 percent of the body SHALL be the lid, lighter than the front face, with 22 px rounded top corners and a 1 px highlight along its top edge.
2. A 2 px seam SHALL separate the lid from the front face: a dark line with a 1 px lighter line under it.
3. THE front face SHALL be the lower 70 percent, darker towards the bottom, with 14 px rounded bottom corners.

### 3. The front face parts

1. AT the left THE face SHALL carry an embossed plate reading "Tickertape" in the app-name font at 13 px, a little lighter than the face.
2. AT the right THE face SHALL carry the power light, an 8 px round lamp with a soft glow: green (`#43c47a`) when ready, orange (`#f0a070`) and pulsing while printing. With reduced motion it SHALL NOT pulse.
3. NEXT to the light THE face SHALL carry a decorative Feed key, 36 by 20 px, recessed and rounded with a 1 px inner shadow, with "Feed" at 10 px under it. THE key SHALL be `aria-hidden` and SHALL NOT be a button.
4. THE lamp SHALL keep `data-lamp` and the words READY and PRINTING for screen readers.
5. A brass band 8 px tall SHALL run across the face above the slot, with an 8 px round screw head near each end.

### 4. The slot and the lip

1. THE slot SHALL be across the bottom of the face: the paper width plus 16 px wide and 12 px tall, `#050405` inside, with an inner shadow at its top.
2. UNDER the slot THE tear lip SHALL be a 6 px metal strip with a saw-tooth lower edge: brass in both looks (dark `#8f7b52` with highlight `#b9a476`; light `#b8924f` with highlight `#e6cd93`).
3. THE paper SHALL hang straight down out of the slot. ITS top edge SHALL start inside the slot, so no paper is ever above or across the printer.
4. THE lip SHALL cast a soft shadow about 10 px deep on the paper just below it, from black at about 35 percent to clear.

### 5. Looks and finish

1. BOTH looks SHALL come from `--tt-*` tokens, with fallbacks for the kit alone.
2. THE finish SHALL be subtle: gentle gradients and soft shadows, no hard bevels, no outlines.
3. THE ScreenPrinter Control's children SHALL be the body (lamp inside it), the paper, the reader text, then the tear buttons.

## Amended by front-exit-printer (4 December 2026)

Requirement 4 (the slot and the lip): the slot is now in the front face, 28 px above the bottom of the body, 10 px tall, with a rim, and the lip is a metal tear bar. See `.kiro/specs/front-exit-printer/requirements.md`, requirements 1 and 2.
