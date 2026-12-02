# Run record: playground

Date: 2026-12-02
Branch: `feature/playground` (not merged)
Spec: `.kiro/specs/playground/`

## Result

The site has a second page at `/tickertape/playground/`. A visitor edits a receipt document (JSON) in a box. After 300 ms of stillness the document is checked and, if valid, printed on the screen printer. If it is not valid, a message says what is wrong and where, and the last good receipt stays on the screen. `pnpm test` (typecheck, then vitest) passed before the commit, and `pnpm prove` in `tools/prove/` passed.

| | Test files | Tests |
| --- | --- | --- |
| Before (master a91800f) | 416 | 2,781 |
| After | 419 | 2,797 |

## What was built

- `site/playground/index.html`: the page, a real file in the build (`dist/playground/index.html`).
- `site/src/playground.ts`: the browser glue. It uses `ScreenPrinter` and `usePrinting`, as the home page does, with reduced motion on so the paper comes out in one go. Prints are queued.
- `site/src/playground-core.ts`: `checkDocument` runs the kit's `expand`, `layout` and `render` for 58 mm paper and gives the kit's error text with its place in plain words ("part 2, field text"). `site/src/playground-examples.ts`: four examples (hello receipt, to-do list, story stub, small table). `site/src/playground-text.ts`: the words.
- `site/vite.config.ts`: a second page input. `site/index.html`: one footer link, "Try the playground". `site/src/style.css`: styles in the site's look.
- No new kit part, no network, no storage.

## Tests

- `site/test/playground-core.unit.test.ts`: each example is accepted, the hello example is the hello document, bad text always gives a plain message, messages name the part, the words pass the style rules.
- `site/test/playground.browser.test.ts` (Chromium, 127.0.0.1 only): starts with the hello receipt, a typed change prints the new receipt, an invalid document shows the message and the old receipt stays, each example button prints, the links work and a reload works.
- `site/test/playground-build.test.ts`: the page is in the build with a version, links go both ways, and `assembleArtifact` plus `checkArtifact` find no defect.
- `site/test/page.browser.test.ts`: the failed-draw test counted four links on the home page. It now counts five, because the home page has one more link. No check was weakened.

## Not done

- `tools/prove/` was not given a case for the playground page. It still passes, and the page is in the assembled artifact that it serves.
- Keyboard and screen reader checks of the page were not run by hand. The message sits in a `role="status"` element, which is untested with a real screen reader.
