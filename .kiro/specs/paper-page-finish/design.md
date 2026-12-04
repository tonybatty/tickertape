# Design: Morning Paper page finish

## Print button (Requirement 1)

`apps/brief/src/ui/machine.css`. The disabled rule `opacity: 0.5` is dropped for the busy state: the `PrintButton` already sets `disabled` while busy, so the page styles `.print-bar .tt-print:disabled` with full opacity and the key colours. The progress strip is a `::after` on the button, `height: 3px`, `width: var(--tt-sent, 0%)`, coloured by `--tt-print-strip` (`#9a4f24` dark, `#b8924f` light). `Machine.ts` passes the percent sent (`job.sent / job.total` when sending) as the inline `--tt-sent` of the print bar. The bar loses `backdrop-filter` and gets an opaque `--tt-desk` background, so no blurred shape shows at the ends. The label "Printing" is `KIT_TEXT.printButtonBusy`. The 300 ms return is the job state going back to idle, which `use-printing.ts` already does after the cut; the check measures it.

## Masthead boxes (Requirement 4)

`apps/brief/src/receipt/broadsheet/compose.ts`. `leftEar` and `rightEar` are exported with their box size, and the box text is set inside a width of `w - 2 * (U + 4)`, where `U` is 8, so a word wider than that is a layout failure, not a clip. If "ONE PENNY" at size 12 small caps is wider than the room on 80 mm paper (ear 96 dots), the size drops to the largest size that fits. The check renders both ears at 80 mm and 58 mm, both editions, finds the ink bounding box of everything inside the 1 dot box line, and asserts at least 4 dots to each side. It also asserts that the words recorded for the picture still hold every word.

## Switches (Requirement 7)

`kit/web/src/newspaper.css` (`.tt-switch`, used by the Story dispenser's Dark tales) and `apps/brief/src/ui/machine.css` (`.haunt-switch`, used by Daily Haunt and the Sections list) get `[data-look="dark"]` rules with the colours in the requirement. The light look rules are not touched.

## Form (Requirement 9)

`Form.ts` and `machine.css`. The location button gets `white-space: nowrap`, `min-height: 44px`; under 600 px `.row` for the place wraps and the button is `flex-basis: 100%`. The Sections `legend` gets the `.field > label` style and the intro the `.order-intro` style. The `FitsPanel` moves into the form, after the Paper length field, with `margin-top: 8px`.

## Correctness properties

- Property 1: A busy Print button is opaque, in key colours, with a strip of the percent sent. Validates: Requirements 1.1, 1.2, 1.3.
- Property 2: The Print button returns to its label 300 ms after the cut. Validates: Requirement 1.4.
- Property 3: Every masthead box keeps 4 dots around its text on both widths and editions. Validates: Requirements 4.1, 4.2.
- Property 4: The ink limit, black dots and 45 cm fit hold after the change. Validates: Requirement 4.3.
- Property 5: Dark look switches have the specified track, edge and knob in both states, and light look switches are unchanged. Validates: Requirements 7.1 to 7.4.
- Property 6: The form layout holds at 1920, 1440 and 390 wide. Validates: Requirements 9.1 to 9.4.
