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

## 3. Round 7 group I: docs refresh

Branch `docs/round7-final`, from master `b4eaeeb`. Spec: `.kiro/specs/docs-round7/` (amends the judge-pack tests; nothing else loosened).

**Pictures (I.1).** `site/scripts/readme-shots.ts readme` now writes four 1920 by 1080 pictures to `docs/images/`: `site-first.png` (new), `story-dispenser-story-out.png` and `morning-paper-printing.png` (replaced in place), `daily-haunt-printing.png` (new). The Story dispenser picture now presses a shelf key and then Print story, and is taken mid-print, not tapped to finish. I viewed each one: the site shows the hello receipt coming down out of the slot (light look); the Story dispenser shows a story in the dark look with "Printing, 38% sent" and the paper below the slot; the Morning Paper shows the sudoku answer, two to-dos and the upside-down riddle answer part way out (light look, "Printing, 20% sent"); the Daily Haunt shows the same in the dark Haunt look with coffin ticks ("Printing, 15% sent"). All four have the paper coming down from the slot and the printer fixed.

**Text (I.2, item 9).** `README.md`, `docs/kiro-writeup.md` and `docs/write-up-facts.md` now cover the desktop printer and downward feed, `print=now` and the Kiro Crew schedule, the 30 riddles, the saying of the day, the light and dark look, the Sections switches, gentle news, no story in the paper, the print buttons, printer recognition and the paper question, and the 5 mm head and 20 mm tail. No mention of sound is left. The MUNBYN real print on 3 December is written as Tony's statement, with a link to `records/2026-12-03-round-7b.md` and a plain note that no record file proves it. The MUNBYN USB IDs are stated as a TODO in `kit/web/src/known-printers.ts`. The hooks, skills, MCP server and Power rows stay "built, not yet run". Bonus category, Outside help and Other tools are untouched.

**Counts (I.3).** At master `b4eaeeb` (`pnpm facts:snapshot`): 469 commits (2 on 30 November, 228, 100, 133 on 3 December, 6 on 4 December), 353 properties across 36 specs, 85 spec folders (with `docs-round7`), `pnpm test` 499 test files and 3517 tests passed, 3 files and 12 tests skipped. The README sentence now says "At commit `b4eaeeb`".

**Checks changed.** `kit/core/test/judge-pack/history.ts` (opening sentence takes a fifth day), `judge-pack.test.ts` (days of the work allow 4; "paper widths" skips "mm head" and "mm tail"; new "head and tail" claim 5 and 20), `finish-readme.test.ts` (four README pictures in order, each 1920 by 1080 as before).

**Final checks (I.5).**
- `pnpm test`: 499 test files passed, 3 skipped; 3517 tests passed, 12 skipped. No rerun needed. (A first run before the README named the new pictures failed one judge-pack test, as expected.)
- `pnpm release:check`: items 1 to 4 PASS; items 5, 6, 7 MANUAL (live site, video, README numbers).
- `pnpm stories:check --release`: exit 0, "The library is sound", notices only.
- `pnpm --filter ./site --if-present build`, the same for `./apps/stories` and `./apps/brief`: built.
- `pnpm deploy:assemble`: wrote 35 files to `out/pages`. `pnpm deploy:check`: "The Artifact in out/pages has no defects."
- The publish workflow was not run, and no `gh workflow run`.

Not checked: the live site, the video link, and the README numbers by hand.
