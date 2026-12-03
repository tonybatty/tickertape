# Bugfix Requirements: The Daily Haunt cuts its tarot card first

## Introduction

A visitor turns the Daily Haunt on, with weather and news, at the default 35 cm. The tarot card is the Haunt's main feature, but the length budget removes it before the riddle and "On this day". The visitor gets a paper without the card.

## Current behaviour

- In the Haunt the card has priority 4, below the riddle (5) and On this day (10), so it is cut first after the saying (which the Haunt does not have).
- On the sample day (2026-12-01, London, 35 cm) the 80 mm Haunt prints without the card.

## Expected behaviour

1. WHEN the Haunt is on, with weather and news, at 80 mm and a 35 cm budget, THE paper SHALL print the tarot card and be no longer than 35 cm, on any date.
2. WHEN the Haunt must cut Sections to fit, THE paper SHALL cut the riddle, then On this day, then the moon, the story and the sudoku, in that order, and SHALL cut the card only when none of those is left.
3. AT 58 mm THE same order applies. The record says what the 58 mm paper keeps and whether the card fits.
4. THE everyday paper SHALL cut in the same order as before (saying, then riddle first).

## Unchanged behaviour

- The ink limit, the 35 cm rule, every other Section's priority, and the Haunt's words.
- The everyday paper has no card.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1 | `apps/brief/test/receipt/haunt-card.property.test.ts`, Property 1 |
| 2 | Property 1 (second test) |
| 3 | Property 1 (third test), `records/2026-12-03-polish.md` |
| 4 | Property 1 (fourth test), existing `build.property.test.ts` |
