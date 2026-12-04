# Requirements: README picture, app titles, merge marks, site icon and hello receipt

Tony, 4 December 2026, morning fixes 1c, items 1, 2, 5 and 6. This amends `finish-pages-readme` (the README picture test) and `docs-round7` (Requirement 6, four pictures).

## Requirement 1: The README picture

1. THE README SHALL show `docs/images/tickertape-readme-hero-1600x800.png` at the very top, right under the title, with the alt text "Tickertape: a story printed on a receipt printer from a web page".
2. THE four screen pictures under For judges SHALL stay as they are.
3. THE README picture test SHALL allow this one picture above For judges, and no other.
4. `NOTICE` and `docs/kiro-writeup.md` SHALL say that Codex made this picture outside Kiro, from Tony's own photo of his printer, with a generated backdrop.
5. THE write-up's sections Bonus category, Outside help and Other tools SHALL stay as Tony left them.

## Requirement 2: App titles

1. THE Story dispenser's page title SHALL be "Story dispenser · Tickertape".
2. THE Morning Paper's page title SHALL be "The Morning Paper · Tickertape".
3. THE link preview titles (`og:title`, built by `kit/deploy/src/preview.ts` from the page title; Twitter reads `og:title`) SHALL be the same.
4. THE Daily Haunt page sets no `document.title` at run time (it changes the heading only), so no Daily Haunt title exists to change.

## Requirement 5: No leftover merge marks

1. `records/2026-12-04-morning-1b.md` SHALL keep both sections and carry no merge mark.
2. NO committed text file outside `node_modules` SHALL have a line starting with `<<<<<<< `, a line that is exactly `=======`, or a line starting with `>>>>>>> `. Binary files are skipped.

## Requirement 6: Site icon and hello receipt

1. EVERY page of the site SHALL link the same icon as the apps, so a browser asks for no `/favicon.ico`, and the icon is served (status 200) from the built pages.
2. AT 1920, 1440, 1366 and 390 wide, AFTER the feed, THE first row of ink of the hello receipt SHALL lie below the bottom of the printer's tear bar.
3. THE fix, if one is needed, SHALL be in `site/` only, not in the shared printer.

## Unchanged

The kit's printer, the receipt, the Story dispenser panel and the shared status row.

## Roadmap table

| Tony's ask | Requirement |
| --- | --- |
| Picture at the top of the README with the alt text | 1.1 |
| Four screen pictures stay, test allows the new one | 1.2, 1.3 |
| Codex credit in NOTICE and the write-up | 1.4, 1.5 |
| Titles say Tickertape, link previews follow | 2.1 to 2.4 |
| Merge marks removed, check added | 5.1, 5.2 |
| Site icon | 6.1 |
| Hello receipt clears the slot | 6.2, 6.3 |
