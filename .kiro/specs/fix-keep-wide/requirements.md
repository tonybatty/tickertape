# Bugfix Requirements: Check: keep the wide Story dispenser and the Morning Paper's fetch on open

## Introduction

Tony confirmed two things stay as they are: the wider Story dispenser on a laptop, and the Morning Paper fetching weather and news when the page opens. This is a check, with one test added for the width.

## Current behaviour

- The dispenser's machine column is `44rem` from 640 px up.
- The Morning Paper requests Open-Meteo and the Wikimedia feed when the page opens. `print.e2e.test.ts` waits for the Open-Meteo request on load and counts the Wikimedia request.

## Expected behaviour

1. On a laptop the dispenser's machine is at least 640 px wide.
2. The paper still fetches both feeds on open.

## Unchanged behaviour

- Everything. No source file changes.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1 | `apps/stories/test/browser/layout.browser.test.ts` (fix-keep-wide) |
| 2 | `apps/brief/test/e2e/print.e2e.test.ts` (existing, `open()` and the feed counts) |
