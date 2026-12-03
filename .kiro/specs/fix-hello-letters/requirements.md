# Bugfix Requirements: Letters on the site's hello receipt break up on a phone

## Introduction

On a 390 px phone the hello receipt is wider than its box, so the site shrinks it with CSS `zoom` (0.8, 0.7 or 0.6). The kit sets `image-rendering: pixelated` on each canvas, so the shrink drops rows and columns of dots. "This" prints as "Ihis" and "Dots" as "Uots".

## Current behaviour

- At 440 px and narrower, `#hello-paper` is zoomed below 1 and its canvases are still sampled nearest-neighbour.

## Expected behaviour

1. When the paper is shrunk, its canvases are smoothed, and every letter can be read.
2. At a laptop width, where the paper is not shrunk, the canvases stay dot-exact (pixelated).

## Unchanged behaviour

- The kit's canvas surface and the apps' screen printers.
- The zoom steps and the no-sideways-scroll rule.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1 | `site/test/layout.browser.test.ts` (fix-hello-letters, phone) |
| 2 | `site/test/layout.browser.test.ts` (fix-hello-letters, laptop) |
