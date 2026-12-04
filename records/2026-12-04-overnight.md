# Overnight record, 4 December 2026

## 1. The no-flash flake

Branch `fix/no-flash-flake`, from master 9806412. Spec: `.kiro/specs/no-flash-flake/`.

**Symptom.** `Property 5 (no-flash)` in the light look failed about two runs in three: move to the Morning Paper, grey 202 to 220, overshoot 9.08 against the limit of 8.

**Cause, measured.** The per-frame grey of the sampled patch on that move was `202 202 ... 202 229 220 220 ...`: one frame at 229, brighter than both desks. The same frame read 196 .. 217 .. 208 in a patch at x 700, y 600, and every other patch read the same 9 grey jump, so it was not the header, a text edge or a shadow in the 12 pixel patch. The ratio 229/220 and 217/208 is 1.04 in both: for one frame the default view-transition cross-fade (`plus-lighter` of the old fade-out and the new fade-in) sums to about 104 percent. In the dark look the same 4 percent is under one grey level, so it passed. Which frame shows it depends on the recording's 25 frames a second, so the failure came and went. It was a real one-frame brightening of the whole window, not video noise.

**Fix.** In `site/index.html`, `apps/stories/index.html` and `apps/brief/index.html`: the old snapshot has `animation: none`, the new one fades in with normal blending. Test and limit unchanged. A first try that kept the default animations and only set normal blending was worse (overshoot 39 and 16), and was dropped.

**Ten runs of `tools/prove/test/round7-cd.browser.test.ts`, all 9 tests each:** run 1 pass, 2 pass, 3 pass, 4 pass, 5 pass, 6 pass, 7 pass, 8 pass, 9 pass, 10 pass.

**Full `pnpm test`.** Spec folder count is now 80 (README, `docs/write-up-facts.md`, `docs/kiro-writeup.md`). `apps/brief/test/e2e/release.e2e.test.ts` failed once inside the full run and passed alone and in the next full run: `pnpm test` 494 files passed, 3490 tests passed, 12 skipped.
## 2. Morning Paper descriptions

Branch `fix/morning-paper-words`, from master 9806412. Spec: `.kiro/specs/morning-paper-words/`.

The paper prints no story since round 7b (`storyStub` is a QR code to the Story dispenser), but four places still said it did. Changed to match `apps/brief/src/receipt/sections.ts`:

- `apps/brief/index.html`: the intro names gentle news, on this day, the sun, a riddle, a sudoku and to-dos, and says each part can be switched off. `apps/brief/src/ui/text.ts` held no story claim.
- `README.md`: the Morning Paper paragraph, and the false line that the Haunt changes only the look (it adds the moon and a card of the day and drops the saying).
- `docs/kiro-writeup.md`: the Morning Paper bullet. `docs/write-up-facts.md` made no story claim.
- `site/src/copy.ts`: the card claims are "gentle news" and "a riddle" (the `story` claim never matched an id), and the line adds "You can switch off any part." Tests `site/test/copy.unit.test.ts` and `site/test/built-page.test.ts` follow, by this spec. The site's "a small daily paper and a story to print from it" is true (the story comes from the Story dispenser) and stays.

Spec folders 79 to 80 in `README.md`, `docs/write-up-facts.md`, `docs/kiro-writeup.md`. Merged with section 1 the count is 81.

`pnpm test`: 494 files passed, 3 skipped; 3490 tests passed, 12 skipped. No judge-pack check was loosened.
