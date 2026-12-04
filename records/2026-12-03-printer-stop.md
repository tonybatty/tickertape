# Record: the tear lip stays off the paper, and the paper stops without a jolt

Spec: `.kiro/specs/printer-stop/`. Branch `fix/lip-and-stop`.

## What changed

- The tear lip is a child of the printer body, a 4 px brass strip at its foot. The saw-tooth edge and the shadow under it are gone, because both lay on the paper.
- The paper starts at the body's foot (`margin-top: 0`, was `-12` px).
- The knife line and the paper jolt are deleted from `kit/web/src/press.css`. The `cut` prop, the `data-cut` mark and the 900 ms hold stay, so pages and scripts that wait on them still work. Real printers still cut.

## Checks that changed

- `kit/web/test/press.css.unit.test.ts`: the lip test now expects a 4 px strip at `bottom: 0` with no `::before` or `::after`. The paper test expects `margin-top: 0`. The jolt test and the knife line in the reduced-motion test are removed.
- `kit/web/test/press-slot.unit.test.ts`: the knife and jolt tests are replaced by "no knife, no jolt, no `data-cut` rule, no animation on the paper".
- `kit/web/test/press.control.unit.test.ts`: the lip is inside the body, and the press's children no longer include it.
- This replaces press-slot requirements 3.2 and 3.3 and desk-printer requirement 4.4 (the lip's shadow).

## Browser checks

`site/scripts/printer-stop-checks.ts`, on the Story dispenser and the Morning Paper, light and dark, at 1920 by 1080 and 390 wide (8 runs).

| Check | Before | After |
| --- | --- | --- |
| Paper top minus lip and body bottom, before, during and after printing | -12 px (-9 px on a phone) | 0 in all 8 runs |
| Largest change of the paper box, 50 ms samples, last feed step to 1.5 s | 0.5 to 4.8 px | 0 in all 8 runs |
| Knife element or generated content | none (the knife only existed while `data-cut` ran) | none |
| Element at the first row of the receipt after printing | the canvas | the canvas |

Pictures at the end of printing are in `records/images/printer-stop/before/` and `records/images/printer-stop/after/`. Viewed after: `story-desktop-light.png` (masthead "Tickertape Supplement" whole under the lip) and `paper-phone-dark.png`.

## Counts

Spec folders: 76 to 77 in `README.md`, `docs/write-up-facts.md` and `docs/kiro-writeup.md`. The judge-pack tests pass.

## Not checked

The "about 10 px lower" settle was not seen as a separate move: the before samples show the jolt moves of up to 5 px. The jolt is gone and the after samples are flat, so the cause makes no difference.
