# Design: the Story dispenser's key panel never covers the printer

In `apps/stories/src/style.css`, the 601 to 1279 px rule makes `.machine` a flex column and gives `.dock` `order: -1` and `position: static`, before and after paper is out. The panel is then laid out above `.paper-area` in the page and never fixed over it. The 1280 px rule and the phone rule are untouched.

## Correctness properties

- Property 1 (requirements 1, 2): at 1920, 1440, 1366, 1280, 1024 and 390 wide, light and dark, before and after a print, the panel box does not overlap the printer body or the status row, and above 600 px does not overlap the paper. Checked by `site/scripts/story-panel-overlap.ts`, run from `tools/prove/test/story-panel-place.browser.test.ts`.
