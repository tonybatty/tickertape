# Design: The Morning Paper page in the machine look

## Parts

- `apps/brief/index.html`: the body takes `tt-desk`. A static `footer.tt-footer` holds `p[data-build-version]`, so the stamp and the deploy check keep working. The `noscript` link stays for visitors without scripts.
- `apps/brief/src/site.ts`: `storiesHref` and `paperHref` from `appLink`, joined at run time so the page never holds the literal path of the other app.
- `apps/brief/src/ui/App.ts`: `FrameHeader`, then a `main.tt-content` with the title block and the grid (form, machine, fits).
- `apps/brief/src/ui/Form.ts`: groups the parts in `.form-part` blocks (hairline separators). The Daily Haunt row keeps the checkbox with `role="switch"` and is drawn as the lever with CSS. Buttons take `tt-button` classes.
- `apps/brief/src/ui/machine.css`: rewritten on the `--tt-*` tokens.
- `apps/brief/src/main.ts`: `applyLook(document.documentElement, haunt)` from the Haunt state.

## Correctness properties

1. **Header.** One `FrameHeader` with the Tickertape link, aria-current on Morning Paper. _Requirement 1._
2. **Title.** `h1` uses Grenze Gotisch at 48 px, centred, text follows the Haunt. _Requirement 2._
3. **Columns.** At 1366 and 1920 wide the form is 400 px, the gap is 48 px, the printer column is sticky. At 390 the form is above the printer and `.machine-paper` has `overflow: visible`. _Requirement 3._
4. **Fields.** Text fields and selects are 40 px tall with a 10 px radius. _Requirement 5._
5. **Print.** The Print button is 60 px tall, full width of the form column, and fixed on a phone. _Requirement 8._
6. **Switch.** One switch named "Daily Haunt", no On or Off word beside it, 48 by 26 px. _Requirement 7._
7. **Waiting line.** 15 px, 4.5 to 1 on its ground in both looks. _Requirement 9._
8. **Look.** `data-look` is "dark" with the Haunt on, "light" otherwise. _Requirement 11._
9. **No scrolling by itself.** The page and the frame do not change scroll while a job prints; after the cut the frame can be scrolled. _Requirement 12._
10. **Centred.** The receipt is centred on the paper within 1 px, measured after the cut. _Requirement 12._

## Choices

- The Print bar stays sticky at the foot of the form column on a laptop as well, so Print is in view at 1366 by 768 (an existing check).
- The static footer is in `index.html`, not in `FrameFooter`, because the build step stamps the version there.
