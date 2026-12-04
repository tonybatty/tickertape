# Design: The on-screen paper at real proportions

`ScreenPrinter` gets the paper width in CSS px from one pure function in `kit/web/src/paper.ts`: `paperCssWidth(paperMm, widthDots, pxPerMm)`. The canvas of `widthDots` dots is drawn at `widthDots * 396 / 576` px at 1920 wide, which is 0.6875 px a dot (a dot is 0.125 mm, so 5.5 px a mm). The paper is `paperMm * 5.5` px: 440 px for 80 mm and 319 px for 58 mm. The print area is 396 px for 576 dots and 264 px for 384 dots.

A scale of 0.6875 is not a whole number, so dots are resampled. The canvas keeps `image-rendering: pixelated` where the browser honours it, which keeps edges hard. A whole-dot scale (1 px a dot, 576 px) would be 31 percent too wide for the 80 mm picture the request asks for. This is the known limit: some dots are one pixel wide and some two.

## Correctness properties

1. **Proportions.** For each paper, print area / paper width equals dots * 0.125 / paper mm, within 1 px. _Requirements 1, 2._
2. **Size.** At 1920 the 80 mm paper is between 400 and 460 px wide. _Requirement 3._
3. **Body.** The body is the paper width plus 96 px. _Requirement 5._
4. **Phone.** At 390 wide the paper is no wider than the column. _Requirement 6._
