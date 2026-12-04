# Design: 30 mm of feed before the cut

## Finding

All real print paths build their profile from `REAL_PAPER_FEEDS` in `kit/web/src/profile.ts`. `withPrintWidth`, `loadSettings`, `choosePaper` and `printNow` copy the profile with a spread, so `escpos` survives. The Morning Paper, the Story dispenser and the hello receipt all reach `escposDriver.encode`, which writes the tail feed once, after the last Band, then `GS V 0`. The partial cuts between stubs are `GS V 66 0` before the last stub, never after it. No path skipped the feed or cut before it. The only fault is the amount: 160 dots (20 mm) does not clear the knife of the MUNBYN.

## Change

- `kit/web/src/profile.ts`: `REAL_PAPER_FEEDS.tailFeedMm` is 30.
- `kit/web/test/real-printer.margins.unit.test.ts`: pins 240 dots instead of 160.
- `story-library/scripts/real-paper-shots.ts`: the "after" profile uses 30.
- No change to `escpos-encode.ts`: its `feed()` already splits at 255 (`escpos.margins.unit.test.ts` pins 40 mm as 255 then 65). Its test keeps 160 because it passes `tailFeedMm: 20` itself, not the profile.

## Correctness properties

**Property 1: The tail is at least 30 mm, then one cut, then nothing.** For each of the three pages and the four printer paths (known MUNBYN, asked 58 mm, asked 80 mm, print=now), the bytes end with the last raster row, feeds of at least 240 dots in steps of at most 255, and `GS V 0` as the last byte, and decode to one receipt. _Checks 1.2, 2.1, 2.2._

**Property 2: The last ink is the last stub.** For the longest Morning Paper, the last ink row of the decoded bitmap lies inside the last picture of the page. _Checks 2.3._

**Property 3: The real profiles ask for 30 mm.** `MUNBYN_ITPP047` and `GENERIC_58MM` have `headFeedMm` 5 and `tailFeedMm` 30, and a job on each ends `ESC J 240`, `GS V 0`. _Checks 1.1, 1.3._

**Property 4: The screen is unchanged.** The decoder reports only printed rows in the bitmap, so the on-screen bitmap is the same. The existing real-paper test for decoding checks it. _Checks 3.1._

## Tests

- `kit/web/test/real-tail.ts`: shared helper. It prints over `createFakeUsb` through `usePrinting`, and reads the tail with `escposDriver.decode`.
- `site/test/feed-30-paper.unit.test.ts`, `apps/stories/test/feed-30.unit.test.ts`, `site/test/feed-30.unit.test.ts`: Properties 1 and 2.
- A fake proves the bytes, not the knife. A real print on Tony's printer is the final proof.
