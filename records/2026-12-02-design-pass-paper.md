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

## Round 4

Review items 2, 3, 4 and 6 were fixed. Item 5 is not changed.

- **Daily Haunt look (item 2).** The release build starts with the Daily Haunt on, and it had never been photographed. The Shots script now shoots both looks at both sizes, first load and printed: `round4-haunt-<laptop|phone>-<first|printed>-<before|after>.png`. All eight were looked at. The dark desk, the lighter machine, the orange Print button and the form controls read well, the text is not hard to read, and nothing overlaps or is cut. The only fault was the sliver (item 4), which showed in the Haunt look too. No Haunt-only change was needed.
- **Printed shots (item 3).** The script now waits until the slip says done, then scrolls the paper to the top of the screen, before the printed shot. `round4-<laptop|phone>-printed-<before|after>.png` (and the Haunt ones) show the printed paper. The round 1 to 3 printed shots did not.
- **Sliver (item 4).** A thin dark strip of the machine showed above the fixed Print bar on a phone. In `apps/brief/src/ui/machine.css` the bar now has a cover in the desk colour just above it, carrying the bar's top line. `round4-phone-first-after.png` and `round4-haunt-phone-first-after.png` show it gone.
- **Test names (item 6).** `apps/brief/test/e2e/layout.e2e.test.ts` now has the tests `Property 1: Nothing overflows sideways`, `Property 2: Print is in view` and `Property 3: The paper is whole`, for each size. The checks are the same.
- **Item 5 (no paper on a phone's first screen).** Not changed. It is Tony's decision. The roadmap puts the paper below the form. See "Left for Tony".

## Left for Tony

- On a phone the first screen shows the form and Print, not the paper: the paper is below the form, as the roadmap says. If a judge on a phone should see a paper at once, the paper could come first on a phone. That is a layout decision, so it was not changed.
- A phone at 1 device pixel (not a real phone) cannot show an 80 mm paper at 1 pixel per dot in 390 px, so the paper scrolls sideways inside its box there. At 2 pixels or more it fits. A 58 mm paper (384 dots) would fit at 1 pixel.
- The dispenser's own phone layout was not checked in this pass.
- (Fixed in round 4.) The thin dark sliver above the fixed Print bar on a phone.
- (Done in round 4.) The Daily Haunt look was photographed and looked at.
