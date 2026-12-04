# Design: The story ticket and the site finish

## Cause

- Text lines in the kit move in whole 12 dot cells, so a text only block cannot be centred within 1 dot on every paper. The ticket's width (58 mm) is also wider than the content on 58 mm paper.
- On the site, `.app-card .tt-button` is a block in a narrow column, the code blocks use `white-space: pre-wrap`, and `hello-document.ts` is laid out for the whole paper with no margin.

## Change

- `apps/stories/src/receipt/ticket.ts` (new): draws the ticket as one picture, the same width as the set pages (544 dots at 80 mm, 352 at 58 mm), centred on the paper like the other pictures. A dashed rule row spans the picture's whole width, so it is 16 dots from each edge. The three text rows are centred inside the picture with `Math.floor`, so their ink centre is within 1 dot. `receiptParts` uses it in place of the kit's `stub`. The kit part is not changed, so no other receipt changes. Its words are exported as `ticketText` for the reader copy and tests.
- `site/src/front.css`, `site/src/style.css`: the card button is `display: flex; justify-content: center; text-align: center; white-space: nowrap; min-height: 44px`; the code and step blocks are `white-space: pre; overflow-x: auto; padding: 16px`.
- `site/src/hello-document.ts`: the hello receipt gets the same side margin as the Story dispenser receipt text (one cell, 12 dots).

## Correctness properties

**Property 1: The ticket is centred.** At 80 mm and 58 mm, each ticket text row's ink centre is within 1 dot of the paper centre. _Checks expected behaviour 1._

**Property 2: The rules are inset.** Each dashed rule's first and last ink columns are 16 dots from the paper edges, at 80 mm and 58 mm. _Checks expected behaviour 2._

**Property 3: The site buttons and blocks.** At 1440, 1920 and 390 wide, in both looks, the two buttons are one line, centred, at least 44 px tall; code and step blocks do not wrap and scroll inside; the page has no sideways scroll at 390. _Checks expected behaviour 3, 4._

**Property 4: The hello receipt has margins.** The blank columns at each edge of the hello receipt bitmap are at least 12 dots (one cell, the Story dispenser text margin) at 80 mm and 58 mm. _Checks expected behaviour 5._

## Choices

- A picture rather than a kit change, because the addendum keeps other receipts unchanged and the kit part's cell grid cannot centre within 1 dot.
- The ticket font is the supplement's serif, so the ticket matches the page above it. The golden pictures `story-58mm` and `story-80mm` are drawn again.
