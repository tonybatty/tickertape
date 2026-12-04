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

## 5. Accessibility, speed and link previews

Spec: `.kiro/specs/a11y-speed-previews/`. Branch `fix/a11y-speed-previews`, from `docs/round7-final` at 52a8f4c. The pages were built as the publish workflow builds them (`buildArtifact` of `tools/prove/src/build-artifact.ts`) and served under `/tickertape/` by `tools/prove/src/pages-server.ts`. Chromium, cache off, service workers blocked. Numbers from `node --import ./kit/core/scripts/register.mjs tools/prove/scripts/a11y-report.ts <pages folder>`.

### axe-core 4.14.1, violations by impact

The same at 390 and 1920 wide.

| Page | Before | After |
| --- | --- | --- |
| Site | none | none |
| Story dispenser | 1 serious (`label-content-name-mismatch`, 3 length buttons), 1 moderate (`region`, 3 parts) | none |
| Morning Paper | 2 moderate (`landmark-no-duplicate-banner`, `landmark-unique`) | none |
| Playground | none | none |
| Gallery | none | none |

Fixes:

- Story dispenser: the length buttons were named "Choose a 3 minute story" while they show "3 minutes", so a voice-control user who says what they see could not press them. The name is now "3 minutes: Choose a 3 minute story", and the number and unit are no longer hidden from screen readers. The page head and the dock are labelled regions. `apps/stories/src/ui/dock.ts`, `apps/stories/src/app.ts`, `apps/stories/index.html`.
- Morning Paper: the page head was a second `header`, so the page had two banners. It is now a labelled region `div`. `apps/brief/index.html`.

### First load, cache off

The local server does not compress, so transfer sizes are larger than GitHub Pages sends. Load is `loadEventEnd`; LCP is the last `largest-contentful-paint` entry. After the fixes; before was within a few ms and 1 KB of these.

| Page | Width | Requests | Transfer | LCP | Load |
| --- | --- | --- | --- | --- | --- |
| Site | 390 | 7 | 949 KB | 60 ms | 49 ms |
| Site | 1920 | 7 | 949 KB | 72 ms | 47 ms |
| Story dispenser | 390 | 5 | 1894 KB | 16 ms | 32 ms |
| Story dispenser | 1920 | 5 | 1894 KB | 24 ms | 34 ms |
| Morning Paper | 390 | 7 | 1386 KB | 16 ms | 124 ms |
| Morning Paper | 1920 | 7 | 1386 KB | 24 ms | 126 ms |
| Playground | 390 | 5 | 503 KB | 40 ms | 35 ms |
| Playground | 1920 | 5 | 503 KB | 40 ms | 34 ms |
| Gallery | 390 | 4 | 408 KB | 12 ms | 32 ms |
| Gallery | 1920 | 4 | 408 KB | 16 ms | 34 ms |

Biggest files: the Story dispenser's script is 1444 KB (722 KB gzipped), because the stories ship inside it; the Morning Paper's script is 886 KB (271 KB gzipped); `feed-step` is 396 KB on the site, playground and gallery; Inter is 344 KB. Both fonts are already preloaded on the site and the two apps. Not fixed here: splitting the stories out of the dispenser's script changes how it loads and belongs to the polish round.

### Links

No broken in-page, relative or site-absolute link on any of the five pages. External links, recorded and not fetched:

- Site, playground, gallery: `https://github.com/tonybatty/tickertape` and `https://github.com/tonybatty/tickertape/blob/master/LICENSE`.
- Story dispenser, Morning Paper: none.

### Link previews

Before: each page had only a `<title>`. No description, no Open Graph or Twitter tags.

After: each page source has a `meta name="description"`. The assembly (`addPreviewTags`, `kit/deploy/src/preview.ts`) adds `og:type`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:image` (with width and height) and `twitter:card` = `summary_large_image`, from the page's title and description and from `siteAddress()`. Each picture is a 1200 by 630 screenshot of the finished page, written to `site/public/previews/` by `tools/prove/scripts/previews.ts`, and ships as `previews/<page>.png`.

| Page | og:url | og:image |
| --- | --- | --- |
| Site | https://tonybatty.github.io/tickertape/ | https://tonybatty.github.io/tickertape/previews/site.png |
| Story dispenser | https://tonybatty.github.io/tickertape/stories/ | https://tonybatty.github.io/tickertape/previews/stories.png |
| Morning Paper | https://tonybatty.github.io/tickertape/paper/ | https://tonybatty.github.io/tickertape/previews/paper.png |
| Playground | https://tonybatty.github.io/tickertape/playground/ | https://tonybatty.github.io/tickertape/previews/playground.png |
| Gallery | https://tonybatty.github.io/tickertape/gallery/ | https://tonybatty.github.io/tickertape/previews/gallery.png |

### The check

`tools/prove/test/a11y-speed-previews.browser.test.ts` pins: no serious or critical axe violation on the five pages at both widths, no broken relative link, and every page has the preview tags with an existing PNG of at least 1200 by 630. `kit/deploy/test/preview.unit.test.ts` checks `addPreviewTags`. `@axe-core/playwright` and `axe-core` (MPL-2.0) are dev dependencies of `tools/prove`, named in `NOTICE`, and ship in no page.

`pnpm test`: 501 files passed, 3 skipped; 3539 tests passed, 12 skipped.

## 4. The night in short

Every step below merged to master only after its branch passed the full suite on GitHub, and master's own run was then green. Nothing was published.

| Step | Master commit | GitHub run (branch) |
| --- | --- | --- |
| 1 and 2. No-flash flake, Morning Paper descriptions | `86417a7` | 47240852883, success |
| 3. Round 7 groups E and H, round 7b items 2, 3, 10 and 11 | `b4eaeeb` | 47244621798, success |
| 3. Round 7 group I and round 7b item 9: docs refresh | `52a8f4c` | 47249374913, success |
| 5. Accessibility, speed and link previews | `0520f79` | 47251242413, success |

- Credits: the usage ledger since 3 December read 1331.58 when the night began and 1494.44 after step 5, about 163 of the 250.
- Still open for Tony: the MUNBYN ITPP047 USB IDs in `kit/web/src/known-printers.ts` (a TODO; read them from `chrome://usb-internals`), the riddles in `docs/riddles.md` to read before they ship, the Story dispenser's 1444 KB script (the stories ship inside it), and the Bonus category, Outside help and Other tools sections of the write-up.
- The screen recordings of round 7 are in the local, git-ignored `records-videos/` folder.
