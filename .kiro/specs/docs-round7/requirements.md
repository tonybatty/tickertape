# Requirements: the round 7 docs refresh

## Current behaviour

1. `README.md`, `docs/kiro-writeup.md` and `docs/write-up-facts.md` state the work ran from 30 November to 3 December, with the counts taken at commit `402e10c`. Master now has commits on 4 December.
2. The facts file's opening sentence names four days. `kit/core/test/judge-pack/history.ts` reads exactly four, and `judge-pack.test.ts` allows only 30 and 3 as the days of the work.
3. The docs say nothing about the desktop printer, the downward feed, the print buttons, printer recognition, the paper question, the 5 mm head and 20 mm tail, or the real print on a MUNBYN printer, and they say no page has run on a real printer.
4. The README shows two pictures of the apps, taken before the machine look and the downward feed.

## Expected behaviour

1. WHEN the docs state the days of the work, THEY SHALL say 30 November to 4 December. THE facts file's opening sentence SHALL add "and N on 4 December", and `history.ts` and the claim "days of the work" SHALL accept it.
2. THE README, the write-up and the facts file SHALL carry the same counts as `docs/write-up-facts.git.json`, taken at the master commit `b4eaeeb`, and the same test counts as the facts file.
3. THE docs SHALL describe: the desktop printer and its downward feed; `print=now` and the Kiro Crew schedule; the riddle (30 plain riddles, the answer upside down at the foot); the saying of the day; the machine look in light and dark; the Sections switches; gentle news; no story in the Morning Paper; the print buttons (Connect only connects, the keys choose, Print story prints); printer recognition and the paper question; a 5 mm head and a 20 mm tail on real paper.
4. THE docs SHALL say the Story dispenser and the Daily Haunt printed on a real MUNBYN 80 mm printer from Chrome on macOS on 3 December 2026, as Tony states it, link `records/2026-12-03-round-7b.md`, and say there is no record file proving it. THEY SHALL say the MUNBYN USB IDs are still a TODO in `kit/web/src/known-printers.ts`.
5. THE docs SHALL not mention sound.
6. THE README SHALL show four 1920 by 1080 pictures: the site, the Story dispenser mid-print, the Morning Paper mid-print and the Daily Haunt mid-print, made by `site/scripts/readme-shots.ts readme`.
7. THE claim "paper widths" in the README test SHALL not match "5 mm head" or "20 mm tail", and a new claim SHALL allow those two numbers, which are in `kit/web/src/profile.ts`.

## Unchanged behaviour

1. The hooks, skills, MCP server and Power rows stay "built, not yet run".
2. "Bonus category", "Outside help" and "Other tools" are Tony's and stay as they are.
3. Every other number, link and claim the judge-pack tests pin.
