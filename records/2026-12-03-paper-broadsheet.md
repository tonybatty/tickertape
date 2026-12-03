# Paper broadsheet (night 2, job 4b)

Spec: `.kiro/specs/paper-broadsheet/`. Branch: `night2/job4b`, from master `3d49f53`.

## Result

The everyday Morning Paper is an old broadsheet front page, and the Daily Haunt is the same paper in a penny dreadful dress. Both are drawn with the 4a kit: blackletter name plates with an ear each side, a framed date line, a tall headline with an italic line, small capital labels between rules, line engravings for weather and sky, the sudoku and to-dos as a back page, and the QR code beside the printer's line. The story receipt and the pages are not touched. No story text changed.

## Pictures

Before (master `3d49f53`) and after, same inputs (London, 1 December 2026, sample weather and news, the real library, two to-dos, a note, 35 cm budget). Made by `apps/brief/scripts/paper-pictures.ts`.

| Paper | Before | After |
| --- | --- | --- |
| Everyday 80 mm | `records/images/night2/job4b/before-paper-80mm.png` | `records/images/night2/job4b/after-paper-80mm.png` |
| Everyday 58 mm | `records/images/night2/job4b/before-paper-58mm.png` | `records/images/night2/job4b/after-paper-58mm.png` |
| Haunt 80 mm | `records/images/night2/job4b/before-haunt-80mm.png` | `records/images/night2/job4b/after-haunt-80mm.png` |
| Haunt 58 mm | `records/images/night2/job4b/before-haunt-58mm.png` | `records/images/night2/job4b/after-haunt-58mm.png` |

| Paper | Length before | Length after | Ink after | Cut after |
| --- | --- | --- | --- | --- |
| Everyday 80 mm | 30.8 cm | 30.0 cm | 9.6 percent | nothing |
| Everyday 58 mm | 33.5 cm | 31.9 cm | 11.4 percent | nothing |
| Haunt 80 mm | 32.6 cm | 34.3 cm | 11.1 percent | nothing |
| Haunt 58 mm | 33.2 cm | 32.8 cm | 12.5 percent | On this day, then The moon (before: On this day) |

All four are inside the ink limit. The everyday paper has no moon section, so "left out" there is the Haunt-only rule, not a cut.

## What was cut

Only the Haunt at 58 mm: On this day and The moon (with the graveyard engraving) are left out by the length budget, in Tony's order. With The moon kept, that paper was 34.9 cm before the margin change and went over once the margins narrowed the text. Nothing else was cut at 35 cm.

## Choices

- **Margins.** The kit allows only three paper widths, so the margin is one character cell (12 dots) each side from a narrower content width and `indent: 1` on every text, image and QR part. Tear lines still run edge to edge.
- **Order.** Front page: name plate, weather, news, On this day, sky, moon, story, imprint and QR, note. Back page: sudoku, then the to-dos. The old order had the sudoku before the story and the stub. The order tests changed to match.
- **Headlines.** The Wikipedia feed has sentences, not headlines. A headline is cut from the sentence before the first connecting word or comma, at most nine words, and the sentence is the italic line. Some read oddly ("The People's Party"). Real headlines need another feed.
- **Issue number.** The day of the year. Price: "One penny". Both are made up for the look.
- **QR code.** Drawn by the kit's own layout and renderer, cropped, and placed beside the printer's line as a picture. Property 10 now reads the new `qr` field.
- **Words in pictures.** `buildPaper` returns `text`, the words of the paper in page order. The tests and the screen printer's reader text use it.
- **Epitaph.** The paper has no quote, so the Haunt's epitaph dress is on the note.
- **Snow** is drawn as cloud. There is no snow engraving.
- **Sudoku today** keeps its pixel digits. Yesterday's answers use the sturdy face at size 14.
- **Text a face cannot draw** (a note with an emoji) stays kit text. To-dos the sturdy face cannot draw keep the plain stub in the Haunt.
- **Haunt test.** Property 20 no longer compares the to-dos' document text, since coffin stubs hold their words in pictures. It checks them in `text` and checks the story words match.
- **Facts.** Spec count in `docs/write-up-facts.md` is 38. Other night 2 branches change that line too.

## What was not checked

- A real print. Everything is checked as dots.
- How the pictures look to people beyond my reading of the PNGs. The ears at 58 mm are small.
- Kerning is not applied, as in 4a.
