# Requirements Document: Design pass, site

## Introduction

A look-and-fix pass over the site in `site/`. The pictures come from `site/scripts/design-shots.ts`, which builds nothing itself: run `pnpm --filter @tickertape/site build` first. Tony's Stage 9 answers in `.kiro/steering/roadmap.md` are the layout to match. No kit code and no feature changes.

## Glossary

- **Picture**: a full-page PNG from headless Chromium. Sizes: laptop 1366x768 and phone 390x844. States: first (just after load) and printed (after a tap has finished the feed).
- **Round**: take the four Pictures, look at each, list what is wrong, fix it in `site/`, take the four Pictures again.

## Requirements

### Requirement 1: Pictures

**User Story:** As Tony, I want before and after pictures of each round, so that I can see what changed.

1. WHEN a round runs, THE script SHALL write four Pictures for the "before" state and four for the "after" state.
2. THE Pictures SHALL be kept in `records/design-pass/site/`, named `round<N>-<laptop|phone>-<first|printed>-<before|after>.png`.
3. THE pass SHALL run three rounds.

### Requirement 2: What counts as wrong

1. IF any Picture shows overlap, content cut off at an edge, horizontal page scroll, or a part with no styling, THEN THE round SHALL list it and fix it.
2. IF anything would make a first-time visitor stumble (a link too small to tap, text too cramped to read, a layout that jumps while the paper feeds), THEN THE round SHALL list it and fix it.
3. IF a Picture does not match Tony's Stage 9 answers, THEN THE round SHALL fix it. Those answers are: the receipt says hello; the name and the one sentence are real text at the top; both app cards are visible without scrolling on a laptop; the document code is shown beside or below the receipt; nothing on the page is untrue.

### Requirement 3: Limits

1. THE pass SHALL change no kit code, except to fix a bug with a test.
2. THE pass SHALL add no feature that is not in the roadmap.
3. THE pass SHALL weaken no test, and every browser test SHALL still pass.
4. THE code shown on the page SHALL stay the same source file as the code that makes the receipt.

### Requirement 4: Record

1. WHEN the rounds end, THE pass SHALL write `records/2026-12-02-design-pass-site.md` with what was wrong in each round, what changed, the picture names, and what is left for Tony.

## Traceability

| Roadmap answer | Requirement |
| --- | --- |
| The receipt says hello | 2.3 |
| Name and one sentence as real text at the top | 2.3 |
| Both app cards visible without scrolling on a laptop | 2.3 |
| Code beside or below the receipt | 2.3 |
| Nothing untrue | 2.3, 3.4 |
