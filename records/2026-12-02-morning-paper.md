# Run record: morning-paper

Date: 1 to 2 December 2026, overnight
Branch: `feature/morning-paper`, from `master` at `a0918d1`, with `master` merged again at `1cbb4a9` (stage 3b). Not merged into `master`.
Spec: `.kiro/specs/morning-paper/`

## Result

All 31 tasks are ticked. `pnpm test` passed after every slice. Before this run, `master` at `a0918d1` had 275 test files and 2132 tests. At the final checkpoint, with stage 3b merged in, `pnpm test` passed with 347 files and 2339 tests. Task 29.2 found nothing to fix. `pnpm --filter @tickertape/app-brief build` passed at every checkpoint.

## What was built

`apps/brief/`, the Morning Paper, in six slices:

1. Masthead, date, place (about 100 cities, or the device's place), sun times, to-dos as stubs, the story stub with its QR code when the site address is set, the note, the length budget and the Fits panel, the page (the Desk, the Machine, the form), the Browser_Test, the service worker, the manifest and the build version.
2. Weather from Open-Meteo, with Last_Good_Data and its age.
3. Headlines and "On this day" from Wikipedia, after the feed check in `docs/research/morning-paper-feeds.md`.
4. A seeded sudoku for every date, drawn as an exact black and white picture, and yesterday's answer.
5. The day's one-minute story from the story library, printed whole.
6. The Daily Haunt switch: Halloween skin, "The Daily Haunt", a countdown, "The Dark Hours" with the full-dark line, the moon, and ghost stories only.

## Tasks and commits

| Task | Commit |
| --- | --- |
| 1 to 10, slice 1 | `846ed5f`, `3f82055` |
| 11 to 14, slice 2 | `635256d` |
| 15, feed check | `9284bc8` |
| 16 to 18, slice 3 | `4758929` |
| 19 to 22, slice 4 | `b6e5f2a` |
| Merge of `master` (stage 3b), and the fixes it needed | `b60b3af`, `2f3205e` |
| 23 to 25, slice 5 | `41a6a80` |
| 26 to 28, slice 6 | `29e855a` |
| 29 to 31 | the commits after `29e855a` |

## Things Tony should know

1. **Stubs: Big_Stub, with the fallback kept.** The run started on `master` without stage 3b, so the Fallback_Stub and the line of `- ` characters were built and tested first. Stage 3b was merged in after slice 4. `detectCapabilities` then found the big stub and the tear cut, so the paper uses them with no change to the paper code. The fallback is still tested with all capabilities forced off. The probe first missed the tear cut: the kit names a placed cut's style `cutStyle`, not `style`. That was fixed in `2f3205e`.
2. **A tear line above the top stub.** Following your stage 3b review note, a tear sits above every to-do stub, the top one included, and none after the last. Requirement 6.5, Property 7 and the task text now say `n` tear lines for `n` stubs.
3. **`@tickertape/deploy` and `@tickertape/story-library` were both on the branch** and are used. `kit/deploy/package.json` has no `exports`, and its index also exports `emitWorker`, which needs `node:fs`. So two small files at the root map the name: `deploy-entry.ts` for Node, Vitest and TypeScript, and `deploy-browser-entry.ts` for the app's browser build. They go when `kit/deploy` gets proper entries. The service worker and the manifest are built.
4. **News check verdict: usable.** Both feeds answered 200 with `access-control-allow-origin: *` and no key. Wikipedia's text is CC BY-SA 4.0. The paper prints the credit and says the headlines are shortened. The licence address is in `NOTICE`, not on the paper.
5. **Fetching departs from your answer (Decision 4).** The page fetches weather and news once when it opens and once on each change of place, as well as on Print. You said only on Print. You may change it.
6. **Daily Haunt default (Decision 6).** On in the release build (`TICKERTAPE_RELEASE=1`), off otherwise. A saved choice always wins.
7. **The browser.** The Browser_Test needs `pnpm exec playwright install chromium` (or `chromium-headless-shell`). `.github/workflows/ci.yml` now runs it as `pnpm --filter @tickertape/app-brief exec playwright install --with-deps chromium`, because playwright is a dependency of `apps/brief` only. The publish workflow needs the same step before `pnpm test`. The orchestrator adds it there.
8. **Settings keys.** The kit's device key was changed to `<appName>:device` (so `paper:device`) as a bug fix to stage 3, outside this spec. The Browser_Test checks that every `localStorage` key and cache name after Print starts with `paper`.
9. **No one-minute ghost story.** With the Daily Haunt on, the story is left out and the Fits panel says `No one-minute ghost story.`
10. **Measured paper length**, from `lengthCm`, for London with the sample weather and news, a note, a real story, and short to-dos: 30.7 cm at 58 mm and 28.0 cm at 80 mm with 2 to-dos, 34.9 cm and 32.2 cm with 8. The design's guess was 60 to 80 cm, so the 60 cm default leaves room. These are measured on the screen printer, not on paper.
11. **The Machine needs your eye.** The Story dispenser has no page yet (`apps/stories/src/` holds only `.gitkeep`), so there was nothing to copy. `Machine.ts` and `machine.css` use class names starting with `machine` so the dispenser can share them.
12. **A kit bug, worked round in the app.** `canvasSurface` in `kit/web` sizes a Tile's canvas the first time it paints it and never resizes it. A paper sent in many chunks showed only its first 56 rows. `apps/brief/src/main.ts` wraps the Surface and repaints when a Tile grows. The Browser_Test now checks that the canvas holds over 1000 rows. No kit file was changed. The fix belongs in `kit/web`.
13. **The app icons are placeholders**, drawn by `apps/brief/scripts/icons.ts` with the kit's `pngDriver`.

## What each property test caught

- Property 6 (sun times): the short Fourier series in the design was 4 minutes out at Reykjavik in March, past the 3 minutes allowed. `sun.ts` now uses the NOAA spreadsheet formulas at each event's own time. The almanac has the 24 rows the task asks for: four dates for each of six places, from the sunrise-sunset.org API (timeanddate.com blocks scripted reads). Two Tromso rows are polar kinds, checked by kind and not by time.
- Property 19 (Fits): caught a Section with no marker when the sudoku was added.
- Property 20 (Daily Haunt): the Halloween skin sets titles in capitals, so the checks compare without case.
- The Browser_Test caught the canvas bug above, the canvas spilling out of its column, and a space left where a tag was in the news ("Party , led").

## What surprised us

- Task 26.1 gives London's full dark as "about 17:15 to about 06:45". Those are nautical twilight times. The design's 18 degrees is astronomical twilight, 17:57 to 05:59 by timeanddate.com, so the test uses those.
- `puzzleFor` takes well under a millisecond a date: the two-year loop of 730 dates ran in about 0.3 seconds.

## Cut, and why

Nothing in the task list was cut.
