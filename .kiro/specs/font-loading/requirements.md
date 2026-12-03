# Requirements: Fonts never pop in

Round 7, group D (ROUND7-REQUEST.md, "D. Fonts never pop in"). The page fonts are TrueType files with `font-display: swap`, so the app name first shows in a fallback face and then changes shape. This part serves the fonts as WOFF2 from the site's own files, preloads the ones the first screen uses, holds the text for about 100 ms and no longer, and gives each font a size-matched fallback. It never touches a receipt document or what prints on real paper.

## Requirements

### 1. WOFF2 from the site's own files

1. EVERY `@font-face` in `kit/web/src/newspaper.css` SHALL name a `.woff2` file under `kit/web/src/fonts/<family>/`, with `format("woff2")`. NO `@font-face` SHALL name a `.ttf`.
2. THE `.woff2` files SHALL come from the committed `.ttf` files by `kit/web/scripts/make-woff2.mjs`, which uses the dev dependency `wawoff2`. THE `.ttf` files and the `OFL.txt` beside each SHALL stay, because the SIL Open Font Licence allows the conversion and the receipt outline generator reads the `.ttf` files.
3. THE built pages SHALL serve the WOFF2 files from their own folder, with no external address.

### 2. Preload

1. THE `<head>` of each page SHALL hold a `<link rel="preload" as="font" type="font/woff2" crossorigin>` for the app-name font (Grenze Gotisch), before the stylesheet.
2. THE body text face is Inter where installed, then the system interface font, and no web font is downloaded for it (machine-frame requirement 2.1). THERE SHALL be no preload for it.
3. THE Blackletter font is used by no page frame class, so it SHALL NOT be preloaded.

### 3. Hold up to about 100 ms, then fall back

1. EACH `@font-face` SHALL use `font-display: optional`. Chromium gives `optional` a block period of about 100 ms, and then shows the fallback for the rest of that page view without swapping, so nothing changes shape after it first appears. On a normal connection the preloaded font is there on first paint.
2. NO `@font-face` SHALL use `swap`, `auto` or `fallback`.

### 4. Size-matched fallback

1. EACH web font SHALL have a fallback `@font-face` with `src: local(...)`, `size-adjust`, `ascent-override`, `descent-override` and `line-gap-override` set so that its text box matches the web font's, and the font stacks (`--tt-font-name`, `--np-font-plate`) SHALL list the fallback right after the web font.
2. THE fallback metrics SHALL be written in the stylesheet as numbers measured from the font file, and a unit test SHALL recompute them from the `.ttf` and check they match to 1 percent.

### 5. Receipt fonts

1. RECEIPTS SHALL be drawn from the glyph outlines compiled into `kit/core/src/raster/type/outlines.generated.ts`. NO receipt code SHALL load a web font or draw text with `fillText`, so a receipt can never redraw in another face.
2. A source test SHALL check that `kit/core/src` and `kit/web/src` hold no `fillText` and no `FontFace` constructor.

### 6. Checks

1. A browser check (Chromium, cache disabled) SHALL load each built page once, sample the box of every text node on every animation frame for the first second, and check that no text node changes width or height after it first appears and that every text node set in a web font shows when the font is already loaded (1, 3, 4).
2. THE unit tests of 1, 2, 3, 4 and 5 SHALL read `newspaper.css`, the three `index.html` files and the sources.

## Roadmap traceability

| Round 7 request, group D | Requirement |
|---|---|
| 1. WOFF2 from the site's own files | 1 |
| 2. Preload the first-screen fonts before the stylesheet | 2 |
| 3. Block up to about 100 ms, then fall back | 3 |
| 4. Size-matched fallback | 4 |
| 5. Receipt fonts loaded before the first line | 5 |
| Check: first load, nothing changes face or size | 6.1 |
