# Design pass: the Morning Paper

Branch `design/paper`. Spec: `.kiro/specs/design-pass-paper/`. Pictures: `records/design-pass/paper/`, named `round<N>-<laptop|phone>-<first|printed>-<before|after>.png`. Taken by `apps/brief/scripts/design-shots.ts`, with the weather and news answered from the test fixtures. The laptop is 1366 by 768 at 1 device pixel, the phone 390 by 844 at 2 (a real phone has 2 or 3). Each round's "before" set is the previous round's "after" set (the same files copied).

Run it: `node --import ./kit/core/scripts/register.mjs apps/brief/scripts/design-shots.ts <round> <before|after>`.

## Round 1

Wrong, from `round1-*-before`:
- On the phone the form ran off the right edge: the Place row, the to-do fields, the Remove buttons and the paper length text were cut (the page scrolled sideways, 420 px wide in a 390 px window).
- On the laptop the paper was clipped at its right edge and scrolled inside its box, because the column was narrower than 80 mm paper at one pixel per dot (640 dots).
- All controls were the browser default: small, unstyled, and under 44 px high.
- The machine did not look like the dispenser: grey box, a thin slot, a border.
- The Fits list sat between the Print button and the paper, so on a phone the paper was pushed further down.

Changed (`apps/brief/src/ui/machine.css`, `apps/brief/src/ui/App.ts`):
- The grid cells may shrink (`minmax(0, 1fr)`, `min-width: 0`), so nothing pushes the page sideways.
- The laptop columns are the form and a 43 rem machine, so the whole 80 mm paper shows. Two columns from 1100 px wide; below that the paper sits under the form. The Print bar is fixed at the bottom below 1100 px.
- Fields, selects, buttons and the to-do group are styled, at least 44 px high, with a visible focus ring.
- The machine uses the dispenser's colours (`#241632` machine, `#150d1c` slot, `#f08a24` buttons), its slot shape (full width, rounded at the bottom) and the same white paper. Values are copied from `apps/stories/src/style.css`; `apps/stories` is not edited.
- The Fits list moved below the machine on a phone (it stays under the form on a laptop).
- New browser test `apps/brief/test/e2e/layout.e2e.test.ts` (Properties 1 to 3). Against the old styles it failed (laptop: paper 608 wide in a 555 box; phone: page 420 wide in 390). It passes now.
- Bug fix with a test change: `site/test/claims.property.test.ts` read every entry of `records/` as a file, so the new `records/design-pass/` folder crashed it. It now reads only `.md` files. The check itself is the same.

After: `round1-*-after`.

## Round 2

Wrong, from `round2-*-before` and a full-page look:
- The printer's own messages and the paper-size picker ("Done. Your receipt has printed.", "Paper size", "Print width") were pale text on the light desk and nearly unreadable.
- On the laptop the machine was taller than the screen, so its bottom was cut.

Changed: the controls sit in their own dark machine panel (same colour as the machine), with spacing for the paragraphs; the paper box on a laptop is at most the screen height minus 11 rem.

After: `round2-*-after`.

## Round 3

Wrong, from `round3-*-before`:
- On the phone the paper sat in a box that scrolled inside the page, so the sudoku and the to-do stubs could only be reached by scrolling in a small window.
- The Paper size and Print width pickers were jammed together.

Changed: below 1100 px the paper box has no height limit, so the page scrolls and the whole paper, the story, the QR stub and the to-do stubs are read in one scroll. The pickers have spacing.

After: `round3-*-after`. The last look found nothing overlapping, cut off or unstyled at either size.

## Left for Tony

- On a phone the first screen shows the form and Print, not the paper: the paper is below the form, as the roadmap says. If a judge on a phone should see a paper at once, the paper could come first on a phone. That is a layout decision, so it was not changed.
- A phone at 1 device pixel (not a real phone) cannot show an 80 mm paper at 1 pixel per dot in 390 px, so the paper scrolls sideways inside its box there. At 2 pixels or more it fits. A 58 mm paper (384 dots) would fit at 1 pixel.
- The dispenser's own phone layout was not checked in this pass.
- A thin dark sliver of the machine shows above the fixed Print bar on a phone.
- The Daily Haunt look (switch on) was not photographed. Its colours are variables and the new styles use them, but it was not looked at.
