# Design: The Story dispenser in the machine look

## Parts

- `apps/stories/index.html`: `body.tt-desk`, header and footer in the markup of `FrameHeader` and `FrameFooter` (same classes), with placeholders `%HOME_HREF%`, `%STORIES_HREF%`, `%PAPER_HREF%` filled by `apps/stories/vite/plugin.ts`. The footer paragraph carries `data-build-version`. Then `<h1 class="tt-name tt-name--title">` and the intro line. The page root has `data-look`, set by `applyLook` from `app.ts`.
- `apps/stories/src/app.ts`: no cover, no scene. The status line and the printer settings sit under the printer. The panel is the `Dock` and keeps `data-testid="dock"`.
- `apps/stories/src/ui/dock.ts`: `.dock-card` with `.dock-head` (heading, then `button.tt-switch.dark-switch` with label, `.tt-switch__slot`, `.tt-switch__knob`, `.tt-switch__state[aria-hidden]`), `p.dark-hint.visually-hidden`, and `.shelves` with three `button.tt-button.shelf-button` holding `.shelf-number` and `.shelf-unit`. Each key has `aria-label` "Print a N minute story". The switch name is its label text, "Dark tales", because the state word is `aria-hidden`.
- `apps/stories/src/ui/cover.ts` and its property: deleted.
- `apps/stories/src/style.css`: page layout only; colours from `--tt-*`. `--tt-printer-w: 640px`, `--tt-paper-w: 520px` (a phone: the kit default).
- `apps/stories/src/theme.ts`: `PALETTE` holds the light tokens of the request.

## Correctness properties

1. **Frame.** The page has one `header.tt-header`, a current Story dispenser link, and a footer stamp in `[data-build-version]`. _Requirement 1._
2. **Panel geometry.** At 1920 by 1080 the panel is 640 px wide, 16 px above the bottom, 20 px radius; keys are 64 px, equal width, 12 px apart. At 390 it is the window less 24 px and keys are 56 px, stacked label. _Requirements 7, 9._
3. **Names.** Role switch named "Dark tales"; the state word is not in its name; the hint is visually hidden but in the accessibility tree. Keys are named "Print a N minute story". _Requirements 8, 9._
4. **Waiting.** No `.shelf-scene`, no cover, no canvas, "Pick a shelf to print a story." under the printer, centred. _Requirements 4, 5, 6._
5. **Nothing above the printer.** While printing, no element with text or picture sits above the printer in the main area. _Requirement 6._
6. **Look.** `data-look` follows the switch. _Requirement 12._
7. **Scroll.** While a job prints the scroll does not change after the first scroll; after the cut the page scrolls. _Requirement 13._
8. **Order and edge.** Name and links share a top edge, and Tab visits the name first. _Requirement 14._
9. **Contrast.** Token pairs at 4.5 to 1 or better. _Requirement 16._

## Choices

- Header and footer are static markup with the kit's classes, not the Vue components, because `stampPage` fills the stamp in the HTML at build time and the build tests read it there.
- `.machine`, `.dock`, `.dark-switch`, `.shelf-button` and `data-testid` names stay, so the tests that find things by them need no new hooks.
