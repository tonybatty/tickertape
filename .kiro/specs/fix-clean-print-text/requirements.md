# Bugfix Requirements: Story text prints with the source book's marks

## Introduction

A visitor prints a Bierce, Saki, Poe or Hearn story and finds underscores round words, footnote numbers such as [1], dashes after commas, double spaces in the middle of a line and lines that start with a space. The stored text keeps the source book's marks, and a Review is tied to it, so it must not change.

## Current behaviour

- Both apps print `story.text` as stored.
- Stored texts hold `_word_`, `[1]`, `--`, `,—` and two spaces after a full stop (7 stories with double spaces, 12 with dashes, 5 with underscores, 2 with footnote numbers).

## Expected behaviour

1. A printed story has no underscores, no footnote numbers or note marks in brackets, no stray dash marks, no double space inside a line and no line that starts with a space.
2. No word changes, and the paragraph breaks stay.
3. The stored text, its word count and its Review hash are unchanged.

## Unchanged behaviour

- `story-library/src/data/**`, `reviews.ts` and `rejections.ts` are not edited.
- The word count printed on the stub is the count of the stored text.
- The unprintable-character check of the stored text.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1 | `story-library/test/cleanForPrint.test.ts` (Property 1) |
| 2 | `story-library/test/cleanForPrint.test.ts`, `apps/brief/test/stories.unit.test.ts` |
| 3 | `apps/stories/test/plugin.unit.test.ts`, `apps/brief/test/stories.unit.test.ts`, the existing review hash tests |
