# Bugfix requirements: the page font is shipped

## Current behaviour

The page frame's sans is `Inter, system-ui, ...` with nothing downloaded (machine-frame requirement 2.1). A Mac draws it in San Francisco. GitHub's Linux runner has neither Inter nor San Francisco, so it draws a wider, taller fallback. On master `97e35ad` the site's text column there is taller, and `site/test/feed.browser.test.ts` "the hello receipt feeds" fails at 1920 by 1080 and 1366 by 768 with "expected 72.6875 to be less than or equal to 56" (Publish run 47217181503). The same page has a different layout on every machine.

## Expected behaviour

1. THE page frame's sans SHALL be Inter, shipped as one WOFF2 file served from the site's own files, `kit/web/src/fonts/inter/InterVariable.woff2`, with its SIL Open Font License text in `OFL.txt` beside it. THE credit comment at the top of the stylesheet and `NOTICE` SHALL name it. This replaces machine-frame requirement 2.1.
2. THE `--tt-font-sans` token SHALL name this shipped face first, then Inter, then the system interface fonts, so a page has the same type on a Mac, Windows and Linux.
3. THE shipped face SHALL use `font-display: block`, so the first layout a test measures, after `document.fonts.ready`, is the shipped face on every machine. Group D of round 7 may later change the display rule; it must keep the layout the same on every machine.
4. THE stylesheet SHALL still hold no external address, and every `url()` SHALL be a local font file.
5. "the hello receipt feeds" SHALL pass at 1920 by 1080 and 1366 by 768 on GitHub's Linux runner with its 56 px limit unchanged.

6. (Merged with round 7 group D, font-loading spec.) THE page sans SHALL keep `font-display: block` while the other web faces use `optional`, and each page head SHALL preload it after the Grenze file. It is shipped as WOFF2 only, since Inter's release has no static TTF and the receipts do not use it. `kit/web/test/fonts.unit.test.ts` checks this.

## Unchanged behaviour

- The 56 px limit and every other check in `site/test/feed.browser.test.ts` stay as they are.
- Grenze Gotisch for app names and UnifrakturCook for receipts are unchanged. Receipts draw from their own outlines and use no web font.
- Which look a page opens with, and every control, are unchanged.

## Tests that change through this spec

- `kit/web/test/frame.tokens.unit.test.ts` Property 5: the sans starts with the shipped face, which is downloaded from the site's own files. Property 6: a `url()` may be a local `.ttf` or `.woff2`.
- `kit/web/test/newspaper.css.unit.test.ts` Property 2: three font files, each beside an OFL.txt; the font folders are `grenze-gotisch`, `inter` and `unifraktur-cook`.
- `site/test/feed.browser.test.ts`: waits for `document.fonts.ready` before it measures, so it measures the shipped face.
