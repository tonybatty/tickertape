# Design: The ornament on the site's first receipt is garbled

## Cause

`halloweenSkinData.marks.ornament.motif` is `}x{`. The pixel face draws `{`, `}` and `x` at the same weight, so the repeat has no gaps to read by.

## Change

- `kit/core/src/components/skins.ts`: Halloween ornament motif `}x{` becomes `/^\\` (the string `/^\`).
- The existing Halloween ornament test changes its expected text. A new test checks the full row is centred and made only of the motif at 384, 512 and 576 dots.

## Correctness properties

**Property 1: The Halloween ornament is clean.** For every paper width, the trimmed full row is `/^\` repeated `floor(columns / 3)` times, and the left and right gaps differ by at most one cell. _Checks expected behaviour 1, 2._

**Property 2: Everyday is unchanged.** The Everyday row is still `~*~` repeated. _Checks expected behaviour 3._

## Choices

- Change the skin, not only the hello document, so every Halloween receipt gets the clean ornament.
- `.kiro/specs/component-library/design.md` still lists `}x{` in its mark table. It is an approved design and is left as it was; this spec supersedes the one cell.
