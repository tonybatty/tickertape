# Design: Picture caption words print in the Morning Paper's news

## Cause

Nothing removes the caption words between the feed and the page.

## Change

- `apps/brief/src/receipt/news.ts`: add and export `stripCaptionWords(text)`. `parseNews` applies it to each headline (after `plainText`), and drops a headline that is empty afterwards.
- `apps/brief/src/receipt/broadsheet/compose.ts`: `news()` applies it to each sentence before `headlineOf` and the italic line.

## Correctness properties

**Property 1: Captions go.** For feed-like sentences with a caption group, the output has no `pictured` and no position-only bracket. _Checks expected behaviour 1, 2._

**Property 2: Other words stay.** The words of the output are the words of the input minus the caption words; sentences with none come back unchanged. _Checks expected behaviour 3._

**Property 3: Idempotent and plain.** Applying it twice gives the same text, and `plainText` of the output equals the output. _Checks expected behaviour 3 and the unchanged `data.ts` check._

**Property 4: The paper is clean.** The built paper's text, at 80 and 58 mm, has no "pictured" when the news has caption words. _Checks expected behaviour 4._

## Choices

- Only bracketed position words are removed, so a plain "left" is never touched.
- "pictured" alone outside the listed phrases stays (it can be a real word in a sentence).
