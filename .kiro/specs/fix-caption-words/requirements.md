# Bugfix Requirements: Picture caption words print in the Morning Paper's news

## Introduction

Wikipedia's "In the news" sentences are written to sit beside a picture, so they carry caption words: "Lewis Hamilton (pictured) wins the title." On a receipt there is no picture, so a reader sees "(pictured)" in a headline and in the italic line under it and wonders what it means.

## Current behaviour

- `parseNews` in `apps/brief/src/receipt/news.ts` keeps "(pictured)", "(pictured left)", "(left)", "(right)", "(pictured centre)" and "in pictured" exactly as the feed has them.
- The lead headline, the smaller headlines and their italic lines print them.

## Expected behaviour

1. A bracket group that is `pictured` plus anything, or only position words (left, right, centre, center, middle, top, bottom, front, back, upper, lower, far, second, third, from, to, and), is removed from each news sentence, with the space before it.
2. The phrase "in pictured" and an unbracketed "pictured left", "pictured right", "pictured centre" and "pictured center" are removed.
3. No other word changes, and no space is left before a comma, full stop, semicolon or colon, and no double space.
4. The same cleaning runs when the paper is built, so news saved before this fix prints clean too.

## Unchanged behaviour

- Words such as "left" and "right" outside brackets ("Left Party", "turned right").
- Brackets with other content ("(born 1950)"), and every other part of `plainText`.
- A saved headline must still equal `plainText` of itself (`data.ts` checks this).

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1, 2, 3 | `apps/brief/test/receipt/caption-words.unit.test.ts` |
| 4 | `apps/brief/test/receipt/caption-words.unit.test.ts` (paper text) |
