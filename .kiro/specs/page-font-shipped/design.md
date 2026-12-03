# Design: the page font is shipped

`kit/web/src/newspaper.css` gains one `@font-face` for "Tickertape Sans", pointing at `./fonts/inter/InterVariable.woff2` with weights 100 to 900 and `font-display: block`. `--tt-font-sans` becomes `"Tickertape Sans", Inter, system-ui, ...`. The pages already take the sans from that token, and the press takes it from the same token, so no page file changes. Vite copies the font next to the built stylesheet, as it does for Grenze Gotisch.

Why WOFF2 and not TTF: Inter's project ships a WOFF2 for the web, about 344 KB for all weights, which is smaller than its TTF.

## Correctness properties

- Property 1 (requirements 1, 4): every `url()` in the stylesheet is a local font file beside an `OFL.txt`, and there is no external address.
- Property 2 (requirement 2): `--tt-font-sans` starts with `"Tickertape Sans"`.
- Property 3 (requirement 5): on GitHub's Linux runner, the space under the hello receipt is at most 56 px at 1920 by 1080 and 1366 by 768.
