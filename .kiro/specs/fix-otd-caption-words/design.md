# Design: Caption words in the "On this day" line

## Cause

`fix-caption-words` put `stripCaptionWords` on headlines only. The "On this day" text goes from `plainText` straight to the page.

## Change

- `parseNews` in `apps/brief/src/receipt/news.ts`: apply `stripCaptionWords` to the "On this day" text after `plainText`, and skip an entry that is empty afterwards.
- `onThisDay` in `apps/brief/src/receipt/broadsheet/compose.ts`: apply it to the saved text before `onThisDayLine`.

## Correctness properties

**Property 1: Parsed text is clean.** For feed-like "On this day" texts, the parsed text has no "pictured" and no position-only bracket, other words are unchanged, and an entry that is only caption words is skipped. _Checks expected behaviour 1, 3._

**Property 2: The paper is clean.** The built paper's text at 80 and 58 mm has no "pictured" when saved "On this day" text has caption words. _Checks expected behaviour 2._
