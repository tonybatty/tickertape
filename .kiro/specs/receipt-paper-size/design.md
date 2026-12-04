# Design: The on-screen paper at real proportions

`ScreenPrinter` gets the paper width in CSS px from one pure function in `kit/web/src/geometry.ts`: `paperCssWidth(paperMm, widthDots, dotsPerMm)` with `PAPER_PX_PER_MM`. The canvas of `widthDots` dots is drawn at `widthDots * 396 / 576` px at 1920 wide, which is 0.6875 px a dot (a dot is 0.125 mm, so 5.5 px a mm). The paper is `paperMm * 5.5` px: 440 px for 80 mm and 319 px for 58 mm. The print area is 396 px for 576 dots and 264 px for 384 dots.

A scale of 0.6875 CSS px a dot is not a whole number, so dots are resampled. On a Retina screen that is 1.375 device pixels a dot, and the canvas uses `image-rendering: pixelated`, so every dot keeps hard edges (some are one device pixel wide, some two). On a 1x screen a dot is less than one device pixel, and nearest-neighbour would drop whole rows of dots, so the canvas is smoothed there (`canvasSurface`, `rendering()`). A whole-dot scale (1 CSS px a dot, 576 px) would make 80 mm paper 640 px wide, 45 percent wider than the 400 to 460 px the request asks for. The paper's side margins are CSS padding on `.tt-paper` from `--tt-print-share`.

## Correctness properties

1. **Proportions.** For each paper, print area / paper width equals dots * 0.125 / paper mm, within 1 px. _Requirements 1, 2._
2. **Size.** At 1920 the 80 mm paper is between 400 and 460 px wide. _Requirement 3._
3. **Body.** The body is the paper width plus 96 px. _Requirement 5._
4. **Phone.** At 390 wide the paper is no wider than the column. _Requirement 6._
