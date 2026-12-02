# Design pass: site (2 December 2026)

Spec: `.kiro/specs/design-pass-site/`. Branch `design/site`. Pictures: `records/design-pass/site/`, named `round<N>-<laptop|phone>-<first|printed>-<before|after>.png` (laptop 1366x768, phone 390x844). Retake them with `pnpm --filter @tickertape/site build`, then `pnpm --filter @tickertape/site design-shots <round> <before|after>`.

## Round 1 (`round1-*-before.png`, `round1-*-after.png`)

Wrong:
- Phone: the receipt (384 dots wide) was cut off on the right and scrolled inside its box.
- Phone: the two app cards were squeezed into two narrow columns, with one-word lines.
- Laptop: a large empty gap in the left column under the browser line, because the receipt box stretched the rows.
- Laptop: the code block was indented 40 px by the default figure margin, and its long lines ran off the right edge and needed a sideways scroll.

Changed (`site/src/style.css`): the paper scales with `zoom` on screens 440, 380 and 340 px wide and narrower; cards stack in one column under 600 px; the grid puts the receipt beside the cards and the browser line, and the code beside the "Use the kit" steps; the figure margin is zero; code lines wrap.

## Round 2 (`round2-*`)

Wrong: the links in the app cards were one line high, a small tap target; the "Use the kit from the repository" heading sat tight against the browser line.

Changed: the card links are inline blocks with 0.5 rem padding above and below; the heading has a top margin.

## Round 3 (`round3-*`)

Wrong: on the laptop, the code block jumped down about 140 px while the receipt fed, because the printer box grew with the paper (compare `round3-laptop-first-before.png` and `round3-laptop-printed-before.png`).

Changed: the paper area has a minimum height of 19.5 rem, the height of the finished receipt. First and printed pictures now have the code in the same place.

## Tests

- New: `site/test/layout.browser.test.ts` (no sideways scroll and no canvas past its box at phone and laptop size; name, sentence and both cards inside the first 768 px on a laptop; code in the paper's column).
- `site/test/page.browser.test.ts`: the laptop order check compared the code with the paper element inside the printer box. The old figure margin made that pass. It now compares with the printer column (`.hello`). Same checks, same order, nothing loosened.
- `site/test/claims.property.test.ts`: the record scan read every entry of `records/` as a file, and `records/design-pass/` is a folder. It now reads files only.

## Left for Tony

- The receipt sits about 18 px left of centre in its box. The kit puts a left margin on each canvas; left as is.
- On a phone the code block wraps long lines without keeping their indent. Scrolling sideways was the other choice. Tony decides.
- The shots are Chromium only. Safari and Firefox were not looked at; `zoom` needs Firefox 126 or later.
