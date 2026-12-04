# Design: the Morning Paper descriptions

Text changes in `apps/brief/index.html` (the `intro` paragraph), `README.md`, `docs/kiro-writeup.md` and `site/src/copy.ts` (`PAPER_CLAIMS`: news is "gentle news", the `story` claim becomes a `riddle` claim "a riddle", and the template adds "You can switch off any part."). `apps/brief/src/ui/text.ts` holds no story claim and is unchanged. Tests `site/test/copy.unit.test.ts` and `site/test/built-page.test.ts` change to the new words. The spec count in `README.md`, `docs/write-up-facts.md` and `docs/kiro-writeup.md` goes to 80.

## Correctness properties

- **Property 1: the card names only printed parts.** Each claim id in `PAPER_CLAIMS` is in `SECTION_ORDER`, and no claim names a story. Validates: Expected 1, 3. Checked by `site/test/built-page.test.ts` (Property 19) and `site/test/paper-line.property.test.ts`.
- **Property 2: the judge-pack checks hold.** `pnpm test` passes with the new count. Validates: Unchanged 1.
