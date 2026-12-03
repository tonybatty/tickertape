# Bugfix Requirements: The README and the site do not say what each app starts with

## Introduction

The Story dispenser starts with Dark tales on, and the published Morning Paper starts with the Daily Haunt on. Tony keeps both. A visitor who sees ghost stories first or a Halloween paper is not told why.

## Current behaviour

- Neither the README nor the site says either default.

## Expected behaviour

1. The README says the Story dispenser starts with Dark tales on, and the Morning Paper starts with the Daily Haunt on.
2. The site's two app cards say the same.

## Unchanged behaviour

- Both defaults, the switches, and a saved choice winning.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1 | `site/test/copy.unit.test.ts` (says what each app starts with) |
| 2 | `site/test/copy.unit.test.ts`, `site/test/built-page.test.ts` |
