# Story pictures (night 2, job 5)

Spec: `.kiro/specs/story-pictures/`. Branch: `night2/job5-pictures`, from master `7327640`.

## Result

19 of 19 pictures pass the rule (artist died before 1956, first published before 1931) and were downloaded, converted and committed. Each story has a plate for 80 mm paper (544 dots wide) and for 58 mm paper (352 dots wide) in `story-library/pictures/`, 504 KB in all. The numbers per picture are in `story-library/pictures/report.json`.

## Pictures that failed

None failed the rule. None failed to download or convert. If one fails later, `pnpm stories:check` prints `No picture for <id>: <reasons>` and that story prints with no picture.

## Pictures that were lightened

Lightened steps (each raises the tone gamma by 0.3) to get inside the ink limit, at 80 mm and 58 mm:

| Story | 80 mm | 58 mm |
| --- | --- | --- |
| `grimm-the-wolf-and-the-seven-little-goats` | 6 | 5 |
| `aesop-the-lamp` | 5 | 5 |
| `hearn-mujina` | 2 | 2 |
| `andersen-the-dumb-book` | 2 | 2 |
| `aesop-the-dog-and-the-shadow`, `aesop-the-lark-burying-her-father`, `bierce-the-other-lodgers`, `aesop-the-bull-the-lioness-and-the-wild-boar-hunter`, `aesop-the-boys-and-the-frogs`, `grimm-mr-korbes`, `chekhov-joy`, `andersen-a-leaf-from-the-sky`, `aesop-the-shepherds-boy-and-the-wolf`, `aesop-the-town-mouse-and-the-country-mouse` | 1 | 1 |

Not lightened: `poe-shadow-a-parable`, `hearn-a-dead-secret`, `aesop-the-wolf-in-sheeps-clothing`, `aesop-the-ass-in-the-lions-skin`, `grimm-the-straw-the-coal-and-the-bean`. The Grimm goats picture is a framed strip with a heavy border, which is why it needed the most.

## Choices

- **Ink limit.** The roadmap gives only the band rule (no near-solid band of 20 mm or more). I added a cap of 35 percent ink over the whole plate, so pictures print light. Lines never go above 85 percent of the period, so no plate has solid black.
- **Plate width.** 544 dots at 80 mm and 352 dots at 58 mm (94 and 92 percent of the print head). The 512 dot setting uses the 352 dot plate, so no dot is resampled.
- **Line screen.** 45 degrees, 6 dots apart along a row, no dither or grey. Plates are at most 1.25 times their width tall; taller pictures are cropped from the centre.
- **Wolf and Seven Goats, year.** `NIGHT2-PICTURES.md` gives 1914 (the scan is a 1914 reprint). The illustration first came out in 1882 with the book, so `firstPublished` is 1882 and the publication line names the 1914 reprint. The caption reads `Walter Crane, 1882`. Both years pass the rule.
- **Engravers.** The record has `alsoCredited` for John Greenaway and the Dalziel Brothers. They are checked by the same rule (died 1890 and 1906). Captions name the artist only.
- **Caption.** `artist, year first published`. `Honore Daumier` is written without the accent, as in the picture list.
- **Place in the story receipt.** After the masthead and before the title: plate, caption, blank line. This is the smallest change. Job 4 moves it.
- **Cover.** A figure above the paper while the job draws or sends. A story with no picture shows the title only. The 80 mm plate is used on every screen, scaled down to the window. Job 7 restyles it. The receipt settles after the page redraws, because the cover leaving the page moves the receipt up.
- **Dependencies.** `jpeg-js` (decode) and `fast-png` (write 1-bit PNG, already used by the kit) in `story-library` as dev dependencies.
- **Facts file.** The spec count in `docs/write-up-facts.md` is now 25, because the judge pack test checks it against `.kiro/specs/`. Other night 2 branches that add a spec will conflict on this one line.

## Sources checked

The Met picture (`hearn-a-dead-secret`) downloaded from `images.metmuseum.org` without a block. Its public domain statement rests on the Met's collection API field `isPublicDomain`, as the picture list says. I did not open the object page.

## Pictures for the record

`records/images/night2/job5/`: `story-with-picture-*`, `story-with-picture-lamp-*` and `story-without-picture-*`, each at 58 mm and 80 mm (made by `apps/stories/scripts/picture-shots.ts`). Page screenshots of the cover are not made. The cover is unstyled until job 7.

## What was not checked

- A real print on paper. The plates are checked as dots only.
- The cover at a phone width in a real browser beyond the existing no-sideways-scroll test, which still passes.
- Weight of the bundle: about 0.7 MB of base64 plates is inlined in the app.
- Test run: `pnpm test` passed in full (425 files, 2869 tests, 1 skipped). An earlier run on a machine at load average over 100 timed out in unrelated browser tests, and passed when repeated.
