# Design: The site front page in the machine look

## Parts

- `site/index.html`: static copies of the `FrameHeader` and `FrameFooter` markup (the page is plain HTML filled by the Vite plugin, so it cannot render the Vue components). The body is `class="tt-desk"`. The intro `<header>` moves inside `<main>` so the page has one banner. The h1 keeps `class="np-plate"` and gains `tt-name tt-name--hero`.
- `site/vite.config.ts`: fills `%LINK_HOME%` for the header name and the Site link.
- `site/src/main.ts`: calls `applyLook(document.documentElement, false)` from `@tickertape/web`'s `dom` entry. The site has no Dark tales state, no storage and no network call, so the look is light.
- `site/src/front.css`: the layout and parts below.

## Layout

A grid. Laptop: `grid-template-columns: minmax(0,1fr) 560px`, gap 48 px, the right column holds the printer and the code. Phone: one column in the order head, paper, apps, browser line, code, use, so the name and introduction come first, then the printer, then the tiles.

## Correctness properties

1. **Source.** The page has the header with three links and one `aria-current`, the footer, one h1, the who-for slot with its sentence, and the footer links to the playground and the gallery. _Requirements 1.1, 1.2, 6.2._
2. **Look.** The root has `data-look="light"` after load. _Requirement 1.3._
3. **Layout.** In Chromium at 1920 by 1080 the printer column is 560 px wide and right of the text; at 390 the order is name, printer, tiles and there is no sideways scroll. _Requirements 2.1 to 2.3._
4. **Type.** Computed sizes and families match requirements 3 and 4 at both widths. _Requirements 3.1 to 3.5, 4.1, 4.2._
5. **Panel.** The code panel has the colours and radius named. _Requirement 5.1._
6. **First screen.** No link to the playground or the gallery is inside the first viewport. _Requirement 6.2._
7. **Header edge.** The brand and nav links share a top edge. _Requirement 7.3._

## Tests that pinned the old site styling, changed through this spec

Listed in the stage record under "Part 3 site".
