# Design: the no-flash flake

In `site/index.html`, `apps/stories/index.html` and `apps/brief/index.html`, the inline `<style>` gets three lines after the existing duration rule: `::view-transition-old(root) { animation: none; }`, `::view-transition-new(root) { animation-name: tt-fade-in; mix-blend-mode: normal; }` and a `tt-fade-in` keyframe from opacity 0 to 1. The old snapshot stays at full opacity under the new one, so a frame is `old * (1 - t) + new * t`, never brighter than the brighter page. The existing duration rule is untouched, so the source test of no-flash property 3 still holds.

## Correctness properties

- **Property 1: no frame leaves the two pages.** Every frame of each move lies between the grey of the page before and the page after, within 8 levels. The test is `Property 5 (no-flash)` in `tools/prove/test/round7-cd.browser.test.ts`, run ten times. Validates: Expected 1, 2.
- **Property 2: the head is unchanged in order.** `kit/web/test/look-script.unit.test.ts` still passes. Validates: Unchanged 1, 2.
