# Design Document

## Overview

`apps/brief/scripts/design-shots.ts` builds the app with the app's own Vite config, serves it with `vite preview` on 127.0.0.1 and drives headless Chromium with Playwright. Weather and news requests are answered by `page.route` from the two fixtures in `apps/brief/test/fixtures/`. Any other host is aborted. Run:

`node --import ./kit/core/scripts/register.mjs apps/brief/scripts/design-shots.ts <round> <before|after>`

Fixes go in `apps/brief/src/ui/machine.css`, `apps/brief/src/ui/*.ts` and `apps/brief/index.html`. The dispenser's look is read from `apps/stories/src/style.css` and `apps/stories/src/ui/dock.ts` and copied as values. Nothing is imported from `apps/stories`.

A browser test, `apps/brief/test/e2e/layout.e2e.test.ts`, holds the measurable rules, so a later change cannot bring the faults back.

## Correctness Properties

### Property 1: Nothing overflows sideways

For each size in {390 by 844, 1366 by 768}, in the first-load and printed states, the page's `scrollWidth` is at most the viewport width, and no `input`, `select` or `button` has a right edge beyond the viewport.

**Validates: Requirements 3.1, 3.3**

### Property 2: Print is in view

For each size, the Print button lies inside the viewport at first load without scrolling, and on the phone its position is fixed.

**Validates: Requirements 3.6**

### Property 3: The paper is whole

For each size, the paper's canvas is not clipped by its container: the container's `scrollWidth` is at most its `clientWidth`.

**Validates: Requirements 3.2**

## Testing

Properties 1 to 3 are one browser test in `apps/brief/test/e2e/layout.e2e.test.ts`, built on the harness in `harness.ts`. The looking is done by reading the Shots.
