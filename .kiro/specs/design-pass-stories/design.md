# Design Document

## Overview

The pass has one script and a set of style and layout changes in `apps/stories/src/style.css`, `apps/stories/index.html` and, where text is wrong, `apps/stories/src/text.ts`.

```
design-shots.ts --build--> temp dist --vite preview 127.0.0.1--> Chromium (390x844, 1366x768)
   --> first load shot --> click "5 minute" shelf button --> wait for feed and tear-off --> printed shot
```

## Components

- `apps/stories/scripts/design-shots.ts`: `pnpm exec node --import ./kit/core/scripts/register.mjs apps/stories/scripts/design-shots.ts --round <N> --stage <before|after>`. It builds with `storiesConfig` from `../vite/plugin.js` (as `test/helpers/build.ts` does), serves with `preview` from `vite` on `127.0.0.1` port 0, and writes PNGs into `records/design-pass/stories/`. It exports a pure function `shotName(round, size, view, stage)` that builds the file name, and a function `layoutProblems(page)` that returns measured facts (sideways scroll, Dock rectangle against the heading and the paper, smallest button size). The measured facts help the eye, they do not replace looking at the pictures.
- The fixed settings: `Math.random` is replaced before the page loads with a seeded function, the clock is fixed with `page.clock`, storage is a fresh context each Shot, service workers are blocked, and requests to other hosts are aborted and recorded.

## Correctness Properties

### Property 1: Picture names follow the rule

For every round 1 to 3, size, view and stage, `shotName` returns `round<N>-<laptop|phone>-<first|printed>-<before|after>.png`, and different inputs give different names.

**Validates: Requirements 1.3**

### Property 2: The page fits at both sizes

For each size, in the first and printed Views, the document is not wider than the viewport, every button is at least 44 by 44 pixels, and the Dock does not overlap the heading or the intro.

**Validates: Requirements 4.1, 4.2, 4.3, 3.3**

## Error Handling

If Chromium is missing, the script stops and prints `pnpm exec playwright install chromium-headless-shell`. If a request leaves 127.0.0.1, the script fails and lists it.

## Testing Strategy

`apps/stories/test/design-shots.unit.test.ts` checks `shotName` with fast-check (100 runs). `apps/stories/test/browser/layout.browser.test.ts` runs the real app in Chromium at both sizes and checks Property 2 using the same measuring function. Both tests are kept after the pass, so the fixes cannot slip back. The pictures are judged by eye, not by test.
