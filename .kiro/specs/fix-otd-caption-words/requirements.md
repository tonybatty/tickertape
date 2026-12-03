# Bugfix Requirements: Caption words print in the "On this day" line

## Introduction

The "On this day" entries in Wikipedia's featured feed are also written to sit beside a picture, so they carry the same caption words as the news: "1945: Soldiers (pictured) raise a flag." The spec `fix-caption-words` cleaned the news headlines and their italic lines, but not this line, so "(pictured)" still prints in the "On this day" section of the Morning Paper.

## Current behaviour

- `parseNews` in `apps/brief/src/receipt/news.ts` keeps the caption words in the `onthisday` text.
- `onThisDay` in `apps/brief/src/receipt/broadsheet/compose.ts` prints the saved text as it is, so news saved before a fix prints them too.

## Expected behaviour

1. WHEN the feed is parsed, THE paper SHALL remove caption words from the "On this day" text with `stripCaptionWords`, the same rule as for headlines.
2. WHEN the paper is built, THE paper SHALL remove them again from the saved "On this day" text, so copies saved before this fix print clean.
3. An entry whose text is empty after cleaning SHALL be skipped, and the next entry used.

## Unchanged behaviour

- `stripCaptionWords` itself: only bracketed position and caption words go, and plain "left" and "right" stay.
- The year, the words "On this day in <year>:", and every other word of the text.
- Saved news still passes the `data.ts` check that a saved text equals `plainText` of itself.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1, 3 | `apps/brief/test/receipt/otd-caption-words.unit.test.ts` (Property 1) |
| 2 | `apps/brief/test/receipt/otd-caption-words.unit.test.ts` (Property 2) |
