# Design Document: Newspaper pages

## Overview

`kit/web/src/newspaper.css` holds the Tokens, four `@font-face` rules and a few parts: `np-page`, `np-plate`, `np-dateline`, `np-headline`, `np-deck`, `np-label` and `np-key`. Each page adds its own stylesheet for layout: `site/src/front.css`, `apps/stories/src/style.css` and `apps/brief/src/ui/machine.css`. The press (`press.css`) is unchanged and still draws the paper.

Fonts are copied to `kit/web/src/fonts/<family>/` with their `OFL.txt`. The copy keeps `kit/core` and `kit/web` free of paths into each other.

## Components

- Front page: `site/index.html` gets the date line, the Slot and the lead body. `site/src/main.ts` writes today's date into `[data-date-line]`. Words are in `SITE_TEXT` (`dateEdition`, `dateFallback`, `datePrice`, `leadBody`).
- Story dispenser: `Dock` puts `np-key` on the shelf buttons. `PALETTE` in `apps/stories/src/theme.ts` holds the new hex values and `style.css` repeats them.
- Morning Paper: `Form` shows `TEXT.orderHeading` and `TEXT.orderIntro`. `machine.css` styles the form as a slip, and the phone rule gives `.machine-paper` `overflow: visible`.

## Correctness Properties

Property 1: Every colour pair reads. For every text and background pair in the Tokens, in both looks, the contrast is 4.5 to 1 or better. _Validates: Requirements 3.1_

Property 2: Fonts ship with their licence. Each `url()` in the Stylesheet names a local `.ttf` that sits beside an `OFL.txt`, and the built stylesheet keeps a legal comment. _Validates: Requirements 2.2, 2.3_

Property 3: No other host. The Stylesheet has no `@import`, no address and no `url()` outside `./fonts/`. In Chromium the front page asks only its own host, and its three faces load. _Validates: Requirements 1.3, 2.1_

Property 4: The front page says what it is. At laptop and phone width the page has one Slot with the placeholder sentence in the first screen, the name plate is blackletter, and no link in the first screen points to the playground or gallery. _Validates: Requirements 4.1, 4.3, 4.4_

Property 5: Nothing runs off the side. At 390 px the front page, the Story dispenser and the Morning Paper have no sideways scroll, and no box in the Morning Paper scrolls. _Validates: Requirements 3.4, 5.3_

Property 6: Reduced motion moves nothing. Every `transition` and `animation` in the Stylesheet sits in the `no-preference` block, and in Chromium with reduced motion the front page has none. _Validates: Requirements 3.3_

Property 7: The keys feel like keys. The three shelf buttons use the condensed face, have a shadow edge, move and thin the edge when pressed, and show a focus ring from the keyboard. _Validates: Requirements 3.2, 6.1, 6.2_

Property 8: The order slip is there. The Morning Paper page shows the order heading and the name plate face. _Validates: Requirements 5.1_

## Testing

Property 1, 2, 3 (file half) and 6 (file half): `kit/web/test/newspaper.css.unit.test.ts`. Properties 3, 4, 5, 6 for the site: `site/test/newspaper.browser.test.ts`. Property 7: `apps/stories/test/browser/keys.browser.test.ts`. Properties 5 and 8 for the Morning Paper: `apps/brief/test/e2e/order.e2e.test.ts`. Existing tests that read the old markup or the old dark colours are changed to read the new ones; none is weakened.
