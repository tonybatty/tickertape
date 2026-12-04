# Bugfix Requirements: the no-flash light test fails two runs in three

## Current behaviour

1. WHEN the walk Site, Story dispenser, Morning Paper, Site is recorded in the light look, THE test `Property 5 (no-flash)` in `tools/prove/test/round7-cd.browser.test.ts` fails about two runs in three, with a grey change of 9.08 against a limit of 8 on the move to the Morning Paper.
2. The cause is in the pages, not the test. The default cross-fade of `::view-transition-old(root)` and `::view-transition-new(root)` blends the two snapshots with `plus-lighter`. For one frame the two fades add up to about 104 percent, so the whole window is about 4 percent brighter than either desk (grey 229 against 202 and 220, measured in every patch of that frame, not only the sampled one). In the dark look the same 4 percent is under one grey level, so it passes.
3. The frame that shows it depends on the timing of the 25 frames a second recording, which is why the failure comes and goes.

## Expected behaviour

1. WHEN a visitor moves between the three pages, NO frame SHALL be brighter or darker than both pages. The old page SHALL stay in place and the new page SHALL fade in over it, so each frame is a mix of the two desks.
2. THE test and its limit of 8 grey levels SHALL stay as they are.

## Unchanged behaviour

1. The cross-fade lasts about 150 ms, the header stays still, and with reduced motion there is no transition (no-flash requirements 3.1 to 3.4).
2. The look script, the theme colour and the head order are unchanged.
