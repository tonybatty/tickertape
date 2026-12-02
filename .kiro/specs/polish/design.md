# Design Document

## Overview

Two parts, no new kit code.

**Checks.** Each of the three apps gets one Chromium test file. All three use the same small helper, copied into each package's test folder as `a11y.ts` (the apps may not import from each other's folders). The helper takes a Playwright `Page` and has three functions:

- `tabThrough(page)`: presses Tab until focus comes back to the first Control or leaves the page, up to 60 times. For each stop it records the tag, the accessible name, the top edge of the box, and whether the computed style has a visible outline (`outline-style` not `none` and `outline-width` above 0) or a `box-shadow` that is not `none`. It also records `tabindex`.
- `unnamed(page)`: reads `page.locator("body").ariaSnapshot()` and returns every line for a button, link, switch, checkbox, textbox, combobox or radio that has no name, or a name with no letter or digit.
- `visibleControls(page)`: the visible Controls in DOM order, to compare with the Tab stops.

The accessibility tree is Playwright's own `ariaSnapshot`, so no library such as `axe` is added.

**Gallery.** `site/src/gallery-core.ts` exports `drawPiece(definition, skin, device)`, which expands one document made of the Piece's `sample` with `componentParts(skin)`, then lays it out and renders it, and returns a `Bitmap` or a plain failure. `site/vite.config.ts` writes the page's list in `transformIndexHtml`: for each Piece of `COMPONENTS` it writes a `<figure>` with a heading, and one `<canvas data-piece data-look role="img" aria-label>` for each Look. `site/src/gallery.ts` draws each canvas from `drawPiece` (1 dot is 1 canvas pixel, scaled by CSS with `image-rendering: pixelated`). A failure replaces the canvas with a sentence.

The page list comes from `COMPONENTS` itself, so a new Piece shows up with no second list.

## Correctness properties

### Property 1: Tab reaches every Control in page order
For each of the three apps, the Tab stops include every visible Control, none has a positive `tabindex`, and the stops go by each box's top, then its left. A move down is a new row. A move up is allowed only 200 px or more to the right, where it starts the next column of a page of two columns. Validates: Requirements 1.1, 1.2.

### Property 2: The keyboard prints
In each app, Tab to the Print button and press Enter (and Space for a button): a receipt appears on the screen printer. Validates: Requirements 1.3, 1.4.

### Property 3: Focus can be seen
Every Tab stop of each app has a visible outline or shadow, with each Switch on and off. Validates: Requirements 2.1, 2.2.

### Property 4: Switches say on or off, and keep saying it
The Dark tales switch and the Daily Haunt switch have `aria-checked` of `true` or `false` before and after Space and Enter, and the value flips each time. Validates: Requirements 3.1, 3.2.

### Property 5: No Control is unnamed
In the accessibility tree of each app, in its first state and after a print, `unnamed` returns nothing. Validates: Requirements 4.1, 4.2.

### Property 6: The receipt is read once, from the text
After a print, the Text_Copy is in the accessibility tree and holds the receipt's text, every canvas of the screen printer is inside an `aria-hidden="true"` element, and the text changes when the receipt changes. Validates: Requirements 5.1, 5.2, 5.3.

### Property 7: The Gallery lists every Piece in both Looks
In the built `gallery/index.html`, for every Piece of `COMPONENTS` there is a heading with its name and one canvas for each Look, with an `aria-label` that holds the name and the Look. In Chromium, each canvas has ink on it and no request leaves 127.0.0.1. In Node, `drawPiece` gives a plain failure for a Piece that cannot be drawn, and the page shows a sentence for it and leaves the others. Validates: Requirements 6.2, 6.3, 6.5, 6.6.

### Property 8: The Gallery is in the build and the artifact
The build has `gallery/index.html` with a build version. The home page links to it and it links back. Every link on it goes somewhere. The assembled artifact holds it and `checkArtifact` finds no defect. Validates: Requirements 6.1, 7.1, 7.2, 7.4.

### Property 9: The Gallery's own words and keyboard
Every string in the Gallery's text passes the site's style rules, and the Gallery passes Properties 1, 3 and 5 as a fourth page. Validates: Requirements 7.3, 7.5.

### Property 10: Drawing is deterministic and fits the paper
`drawPiece` gives the same bitmap twice, the bitmap is as wide as the print head of `GENERIC_58MM`, and it has ink. Both Looks draw every Piece. Validates: Requirements 6.3, 6.4.

## Fixes

A check that fails is fixed in the app, with the check kept as it is. The record names each failure and its fix. A test is never weakened.
