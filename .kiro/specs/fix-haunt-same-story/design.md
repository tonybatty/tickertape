# Design: The Daily Haunt promises a ghost story and prints none

## Cause

`pickStory` took `{ ghostOnly }` and `buildPaper` passed `input.haunt` to it. The one-minute shelf has no ghost story, so the list was empty.

## Change

- `apps/brief/src/receipt/story.ts`: `pickStory(date, stories)` has no option.
- `apps/brief/src/receipt/sections.ts`: the story Section always uses `WORDS.noStory` when the list is empty.
- `apps/brief/src/receipt/words.ts`: remove `noGhostStory` and its reason.
- README.md and product.md say the Haunt changes the look only.

## Correctness properties

**Property 1: The Haunt does not change the story.** For any input, the story Section's words and its Fit are equal with the Haunt on and off. _Checks expected behaviour 1, 3._

**Property 2: pickStory ignores marks.** For any list and date, pickStory is stable, takes only shelf 1, and returns null for none. _Checks expected behaviour 1._

## Choices

- `roadmap.md` line 112 still says the Haunt story is a ghost story. The night brief forbids editing it, so it is left, and this spec and the morning-paper amendment supersede it.
