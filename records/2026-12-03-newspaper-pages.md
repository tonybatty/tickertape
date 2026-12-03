# Newspaper pages (night 2, job 7)

Spec: `.kiro/specs/newspaper-pages/`. Branch `night2/job7`, from master 3d49f53.

## What was done

- One shared stylesheet, `kit/web/src/newspaper.css` (exported as `@tickertape/web/newspaper.css`): tokens for light newsprint, ink, rules, red ink and wood, a dark set under `np-haunt`, and parts for the name plate, date line, headline, deck, section label and the wood key.
- Fonts as web fonts from the repository: UnifrakturCook (name plates), Bebas Neue (headlines, keys), IM Fell English (text). They are copied from `kit/core/src/raster/type/fonts/` to `kit/web/src/fonts/<family>/`, each with its `OFL.txt`. The built stylesheet keeps a `/*!` legal comment naming the three licences. No request goes to another host.
- Site front page: date line (today's date, written by `site/src/main.ts`), blackletter name plate, the old lede sentence as the lead headline, the who-for slot (`<p data-slot="who-for">` holding "Tickertape turns a thermal receipt printer into a small daily paper and a story dispenser."), a lead paragraph, the two apps as ruled columns, the press printing the sample. Layout is in `site/src/front.css`. Playground and gallery still use `site/src/style.css` and are unchanged. Their links stay in the footer, below the first screen (tested).
- Morning Paper: headed "Order to the composing room" slip with a line to the compositor, one order to a dotted rule, small-capital labels, wood-type buttons, the paper beside it at laptop. On a phone `.machine-paper` no longer scrolls inside the page. Fetching on open is untouched.
- Story dispenser: light newsprint, blackletter plate, shelf buttons are wood keys (`np-key`) with a thick edge, a press-down state and a focus ring. The cover from job 5 is restyled as a plate with a double rule and a condensed caption. The wide machine at laptop is kept.
- Reduced motion: the key transition sits in a `no-preference` block, and both apps keep their reduce rule.
- Pictures: `records/images/night2/job7/<site|stories|brief>-<laptop|phone>-<first|printed>-<before|after>.png`, made by `site/scripts/page-shots.ts`.

## Choices

- The shared stylesheet lives in `kit/web`, next to `press.css`, so apps import it by package name. `press.css` has a test that bans `@font-face`, so the fonts are in `newspaper.css`.
- The fonts are copied, not referenced across packages. Cost: about 400 KB of duplicated files. The licence text ships in the repo beside each font and as a legal comment in the built css. The OFL text file itself is not copied into the built output (the deploy check scans text files for addresses).
- The site's lede sentence became the lead headline instead of adding a second headline. The tests keep reading `.lede`.
- The headline class does not change letter case. Bebas Neue draws lower case as capitals, so the text stays as written.
- The who-for slot holds the sentence directly in `site/index.html`, with a comment for job 3b, not a token in `copy.ts`.
- The date line is filled in the browser, so a built page is never stale. It reads "Printed on the web" with scripts off.
- The playground and gallery keep the old dark `style.css`. They are one click off the main path and the request says not to touch them. They will look different from the rest.
- The Daily Haunt keeps its dark desk on the Morning Paper (`np-haunt` tokens). The Story dispenser has no haunt look.
- The Story dispenser PALETTE changed to the light values. Its tests (contrast, hex in `style.css`) still hold. The laptop test that required a dark page now requires a light one.
- Existing tests that read the old markup (`<h1>`, `class="shelf-button"`, `<p class="lede">`) were updated to the new classes. None was weakened or deleted.
- `docs/write-up-facts.md` says 38 spec folders now. Other night 2 branches that add specs will conflict on that number.
- The Morning Paper bar height went from 4.5rem to 5.5rem so the bigger wood Print key stays in view on a phone.

## Tests

`pnpm test` (typecheck then vitest): 439 files passed, 3079 tests passed, 1 skipped.

## Not checked

- Real phones, Safari and Firefox.
- The press paper on a phone narrower than 408 px is smoothed, as in job 6.
- The Daily Haunt look of the Morning Paper was not photographed.
- On a laptop the Morning Paper paper still scrolls inside its box at max height. Only the phone was asked to lose the window.
