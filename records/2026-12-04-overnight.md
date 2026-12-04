# Overnight record, 4 December 2026

## 1. The no-flash flake

Branch `fix/no-flash-flake`, from master 9806412. Spec: `.kiro/specs/no-flash-flake/`.

**Symptom.** `Property 5 (no-flash)` in the light look failed about two runs in three: move to the Morning Paper, grey 202 to 220, overshoot 9.08 against the limit of 8.

**Cause, measured.** The per-frame grey of the sampled patch on that move was `202 202 ... 202 229 220 220 ...`: one frame at 229, brighter than both desks. The same frame read 196 .. 217 .. 208 in a patch at x 700, y 600, and every other patch read the same 9 grey jump, so it was not the header, a text edge or a shadow in the 12 pixel patch. The ratio 229/220 and 217/208 is 1.04 in both: for one frame the default view-transition cross-fade (`plus-lighter` of the old fade-out and the new fade-in) sums to about 104 percent. In the dark look the same 4 percent is under one grey level, so it passed. Which frame shows it depends on the recording's 25 frames a second, so the failure came and went. It was a real one-frame brightening of the whole window, not video noise.

**Fix.** In `site/index.html`, `apps/stories/index.html` and `apps/brief/index.html`: the old snapshot has `animation: none`, the new one fades in with normal blending. Test and limit unchanged. A first try that kept the default animations and only set normal blending was worse (overshoot 39 and 16), and was dropped.

**Ten runs of `tools/prove/test/round7-cd.browser.test.ts`, all 9 tests each:** run 1 pass, 2 pass, 3 pass, 4 pass, 5 pass, 6 pass, 7 pass, 8 pass, 9 pass, 10 pass.

**Full `pnpm test`.** Spec folder count is now 80 (README, `docs/write-up-facts.md`, `docs/kiro-writeup.md`). `apps/brief/test/e2e/release.e2e.test.ts` failed once inside the full run and passed alone and in the next full run: `pnpm test` 494 files passed, 3490 tests passed, 12 skipped.
