# Requirements: The printer as an enamel machine

Round 6, part 2. Changes `kit/web/src/press.css` and the `ScreenPrinter` Control only. Receipt documents and what prints on paper do not change. Round 5's window logic (timing, stepped feed, knife cut, reduced motion) stays.

## Requirements

1. **Resting body.** While no job prints, the printer shall show an 80 px block with corners of 24 px at the top and 14 px at the bottom, a top sheen, a brass band two thirds down, two brass screw heads in the top corners, a layered soft shadow, and a 5 px dark slot with rounded ends along its bottom, all coloured from the `--tt-*` tokens of the light or dark look.
2. **Status light.** The printer shall show an 8 px glowing dot and the word READY or PRINTING in 11 px semibold secondary text at the top right. While printing the dot shall pulse, and under reduced motion it shall not.
3. **Empty rest.** When no paper has been drawn yet, nothing shall hang under the slot.
4. **Paper.** The paper shall have a soft lifted shadow and no border, and a width set by `--tt-paper-w` (default 576 px or less, the 80 mm natural size). A page may set `--tt-printer-w` for the printer width.
5. **While printing.** While `data-window="on"`, the body shall sit at the foot of the window, 67 px tall with the brass band and screws, its top edge a 6 px lip (#1f1b18 light, #050405 dark). The paper shall go behind the body. The 5 px resting slot shall not be drawn.
6. **The band.** While printing, a fixed band 35 px tall and the width of the paper shall sit above the slot: clear at its top, the paper colour at 55 percent, and over its lowest fifth black at about 32 percent. It shall not move with the paper.
7. **After the cut.** The status light shall stay on the body while printing. The tear buttons shall stay hidden until the cut ends, and the resting layout shall then return with the whole receipt below.
8. **Reduced motion.** No animation or transition shall be outside the no-preference media block.
9. **Readable.** Status text shall have a contrast of at least 4.5 to 1 on the body in both looks. The printer shall cause no sideways scroll at 390 px wide.

## Unchanged

Round 5's timing, the 32-row stepped feed, the knife (220 ms) and jolt (900 ms), `--tt-feed` geometry (the lip equals the bottom of the newest row), and the Control's props and tear buttons.
