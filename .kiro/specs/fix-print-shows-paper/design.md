# Design: On a phone, Print on the Morning Paper seems to do nothing

## Cause

`PrintBar` called `paper.print()` and nothing brought the paper into view.

## Change

- `apps/brief/src/ui/Machine.ts`: `showPaper()` scrolls the paper into view when its top is not in the upper half of the screen, and the Print button calls it before `print()`.

## Correctness properties

**Property 1: Print brings the paper into view.** After a press of Print on a 390 by 844 screen, the top of the paper is in the upper half of the screen. _Checks expected behaviour 1._

**Property 2: No jump when already in view.** When the top of the paper is in the upper half of the screen, the page does not scroll. _Checks expected behaviour 3._

## Choices

- Option chosen: take the visitor to the paper (scroll), not show the paper first. The form keeps its place above the paper.
