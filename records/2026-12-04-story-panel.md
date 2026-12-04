# The Story dispenser's key panel never covers the printer (4 December 2026)

Spec: `.kiro/specs/story-panel-place/`. Tony reported the box with the buttons overlapping the printer.

- **Cause:** from 601 to 1279 px wide, the panel sat under the printer before the first print, then was fixed to the foot of the window once paper was out. At 1024 wide after a print it ran from 528 to 752 px, across the paper.
- **Fix:** in that range the panel now stands above the printer, in the page, and never moves. From 1280 px it stays beside the printer, and on a phone it stays fixed at the foot, as before.
- **Check:** `site/scripts/story-panel-overlap.ts`, run by `tools/prove/test/story-panel-place.browser.test.ts`, prints a story at 1920, 1440, 1366, 1280, 1024 and 390 wide in both looks. It found 2 overlaps on master `30a635c` and none after the fix.
- **Pictures:** `records/images/story-panel/before/` and `after/`. Viewed: `before/1920-light-after.png` (no overlap at 1920) and `after/1024-light-after.png` (panel above the printer).
- **Not checked:** the exact window width Tony saw it at. If it still overlaps for him, a screenshot with the window width would pin it.
