# Design: Letters on the site's hello receipt break up on a phone

## Cause

Nearest-neighbour sampling at a fractional zoom. The kit writes the style inline.

## Change

- `site/src/style.css`: in the 440 px query, `#hello-paper canvas { image-rendering: auto !important; }`. `!important` is needed because the kit's style is inline.

## Correctness properties

**Property 1: A shrunk paper is smoothed.** Whenever the computed zoom of the hello paper is below 1, the canvas image-rendering is not pixelated; otherwise it is. _Checks expected behaviour 1, 2._

## Choices

- Smoothing (on screen only, the printed receipt is unchanged) rather than a new paper width, to keep the 58 mm layout the text claims.
- Before and after pictures: `records/images/night2/fix4-*-site-hello-*.png`.
