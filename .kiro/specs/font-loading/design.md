# Design: Fonts never pop in

## Parts

- `kit/web/scripts/make-woff2.mjs`: reads each `.ttf` under `kit/web/src/fonts/` and writes the `.woff2` beside it with `wawoff2` (dev dependency, added with `pnpm add -D -w wawoff2`; no other package in the lockfile compresses WOFF2). Run it with `node kit/web/scripts/make-woff2.mjs`. The `.woff2` files are committed.
- `kit/web/src/newspaper.css`: the two `@font-face` rules point at the `.woff2` files. Two more rules, "Tickertape Grenze Fallback" and "Tickertape Blackletter Fallback", use `src: local("Times New Roman"), local("Times"), local("Liberation Serif")` with `size-adjust`, `ascent-override`, `descent-override` and `line-gap-override`. `--tt-font-name` and `--np-font-plate` become `"Tickertape Grenze", "Tickertape Grenze Fallback", "Grenze Gotisch", "Old English Text MT", serif`.
- Page heads: `<link rel="preload" href="…GrenzeGotisch-Variable.woff2" as="font" type="font/woff2" crossorigin>` before the stylesheet. Vite rewrites the path to the hashed file in the build. The site, the Story dispenser and the Morning Paper each have one. Blackletter is not used by any frame class and has no preload.
- `tools/prove/src/pages-server.ts` learns `font/woff2`, so the built pages are served with the right type.

## Why `optional`

The request asks for text held for about 100 ms and then shown in the fallback. CSS has no value for a 100 ms block followed by a swap. `block` holds for up to 3 s, which is far too long. `swap` has a block period of 0 and then changes shape when the font arrives, which is the bug. `optional` has a block period of about 100 ms in Chromium, and if the font is not ready by then the page keeps the fallback for that page view and loads the font for the next one. Nothing changes shape after first appearance, which is the point of the request. With the preload the font is normally ready before first paint. The cost is that a visitor on a slow first load sees the fallback for that one visit, and the size-matched fallback keeps it from moving the layout.

## Fallback metrics

For a web font with `unitsPerEm` U, hhea ascent A, descent D and line gap G, and a fallback whose "Tickertape" is `w_f` wide where the web font's is `w_w` at the same size: `size-adjust = w_w / w_f`, `ascent-override = A / (U × size-adjust)`, `descent-override = |D| / (U × size-adjust)`, `line-gap-override = G / (U × size-adjust)`. The advance width of the string comes from the font file with `opentype.js` (already in the lockfile) at its default instance, and the fallback width is measured in Chromium once and written into the stylesheet. A unit test recomputes A, D, G and U from the file and compares them to the CSS numbers to 1 percent.

shortcut: the fallback width is measured on one machine's Times New Roman. Another system font gives a slightly different box. Upgrade to one measured fallback per platform if it shows.

## Receipts

Receipt text is drawn from `outlines.generated.ts`, already inside the script bundle, so there is no font to wait for. A source test pins that no code draws with `fillText` or builds a `FontFace`.

## Measuring a pop

`tools/prove/src/pop.ts` adds an init script that, from document start for 1.2 s, runs a `requestAnimationFrame` loop. Each frame it walks the text nodes in `body`, takes a Range rectangle of each, and records the node's id, its text, the rectangle width and height, and `document.fonts.status`. A node's samples before the first one with a non-empty rectangle are ignored. A node whose text changes is dropped (the clock, the printed receipt). For every other node all samples after the first must have the same width and height to the nearest 0.5 px. For nodes whose computed `font-family` starts with "Tickertape Grenze", the first sample must be taken when `document.fonts.check('600 24px "Tickertape Grenze"')` is true.

## Correctness properties

- **Property 1: the fonts are WOFF2.** Every `@font-face` url ends `.woff2`, each file exists, starts with the bytes `wOF2`, and an `OFL.txt` sits beside it. Validates: 1.1, 1.2.
- **Property 2: the display value.** Every `@font-face` has `font-display: optional`. Validates: 3.
- **Property 3: the preload.** Each page head has the Grenze preload before the stylesheet and none for the Blackletter or the body face. Validates: 2.
- **Property 4: the fallback matches.** The overrides equal the numbers computed from the `.ttf`. Validates: 4.
- **Property 5: receipts use no web font.** Validates: 5.
- **Property 6: nothing pops.** In Chromium with the cache off, on the three built pages. Validates: 6.1.
