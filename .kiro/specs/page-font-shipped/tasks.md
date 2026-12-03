# Tasks: the page font is shipped

- [x] 1. Change the checks first (requirements 1, 2, 4)
  - [x] 1.1 `kit/web/test/frame.tokens.unit.test.ts` Property 5 and 6, and `kit/web/test/newspaper.css.unit.test.ts` Property 2, as listed in the requirements.
  - [x] 1.2 `site/test/feed.browser.test.ts` waits for `document.fonts.ready` before it measures.
- [x] 2. Ship Inter (requirements 1 to 3)
  - [x] 2.1 Add `kit/web/src/fonts/inter/InterVariable.woff2` and `OFL.txt` from the Inter 4.1 release.
  - [x] 2.2 Add the `@font-face`, change `--tt-font-sans`, credit Inter at the top of the stylesheet and in `NOTICE`.
- [x] 3. Checkpoint: `pnpm test` passes on the Mac.
- [ ] 4. Checkpoint: the CI run on GitHub's Linux runner passes (requirement 5), on the branch and then on master.
- [x] 5. Record in `records/2026-12-03-page-font.md`.

```json
{"1": [], "2": ["1"], "3": ["2"], "4": ["3"], "5": ["4"]}
```
