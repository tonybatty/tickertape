# Press on screen (night 2, job 6)

Spec: `.kiro/specs/press-on-screen/`. Branch `night2/job6-press`, from master 7327640.

## What was done

- The shared on-screen printer is the `ScreenPrinter` Control in `kit/web/src/vue/ScreenPrinter.ts`. It had no look of its own. It now has one, from `kit/web/src/press.css` (exported as `@tickertape/web/press.css`): a cast-iron head with rivets on a newsprint room, off-white paper with 0.75rem margins, and a lamp that reads PRINTING while a job draws or sends and READY otherwise.
- The paper rises 1.1rem into place when a job starts. The lamp bulb glows while printing. All motion sits in one `prefers-reduced-motion: no-preference` block, so reduced motion moves nothing.
- Daily Haunt: `haunt` true gives a near-black room with a warm light on the press. The press stays lighter than the room (iron 3 to 1 or better, tested).
- API: same props, events and first child. Added optional props `job`, `haunt`, `pressText`, and `PRESS_TEXT` in `kit/web/src/text.ts`.
- The Morning Paper, the Story dispenser and the site import the stylesheet and pass `job`. The Morning Paper also passes `haunt`.

## Choices

- Lamp state comes from a `job` prop, not `surfaceReady`, which is only true after the feed ends.
- The lamp has no `role="status"`. The site test for the hello paper allows no live region inside it, and PrinterStatus already announces the job.
- The dark room is drawn inside the press box, not as a page overlay, so the Print button and the form stay readable.
- The stylesheet leaves canvas sizing to each page. The Morning Paper needs whole pixels per dot. The site gained a shrink-to-fit rule for its canvas.
- The Morning Paper lost its own slot bar (`.machine-slot`), since the press draws the slot, and its machine body side padding went from 1rem to 0.5rem so the 80 mm paper still fits a 390 px phone with the new margins.
- `docs/write-up-facts.md` says 25 spec folders now. Other night 2 branches that add specs will conflict on that number.
- No typeface added, so no licence file. System fonts only.

## Pictures

Before and after, laptop and phone, first and printed, in `records/images/night2/press-<site|stories|brief|brief-haunt>-<laptop|phone>-<first|printed>-<before|after>.png`. Receipts are not changed by this job, so there are no 80 mm and 58 mm receipt pictures.

## Not checked

- Fractional shrink of the site and Story dispenser paper on phones narrower than 408 px blurs dots slightly. The Morning Paper does not shrink.
- Real-device look on Safari and Firefox.
- The suite was slow under load from other workers, with timeouts in browser tests on some runs. Failing files were rerun on their own.
- The pictures were taken before the last padding changes (press side padding 0.75rem, Morning Paper machine padding 0.5rem). Edges differ by a few pixels.
