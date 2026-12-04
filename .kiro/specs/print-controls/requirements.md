# Requirements: Print controls and the first screen

Nothing prints until a visitor presses a print button (ROUND7B-REQUEST.md item 2). The printer, the top of the receipt and the print button fit in the first screen (item 11). One quiet status row sits above the printer (ROUND7-REQUEST.md group H). Nothing here changes a receipt document.

## Requirements

### 1. Print buttons

1. WHEN a visitor presses Connect a printer, THE page SHALL connect and SHALL NOT print.
2. ON the Story dispenser THE lengths 1, 3 and 5 minutes SHALL be one radio group that chooses a length and SHALL NOT print. Exactly one radio SHALL be checked, and the first choice SHALL be 5. (Amended by `.kiro/specs/length-choice/`: this was three keys with `aria-pressed`.)
3. ON the Story dispenser ONE large primary button "Print story" SHALL start printing a story of the chosen length.
4. ON the Morning Paper ONE button "Print paper" SHALL print. Nothing else SHALL.
5. WHEN the address has `print=now`, THE page SHALL print once with no click, as before. The Story dispenser SHALL use the `shelf` parameter, or 5.
6. WHEN a print is running and the visitor presses Print story again, THE page SHALL end the feed and print the chosen length next, as the keys did before.

### 2. The status row

1. ABOVE the printer on all three pages THERE SHALL be one row. The status line SHALL be at its left. Connect a printer, or the printer name with Connected, and the Printer line with Change SHALL be at its right. On a phone the row SHALL wrap to two lines.
2. THE page SHALL show one short status line only. It SHALL NOT show both "Done" and "on the screen" lines.
3. THE Story dispenser's idle line SHALL read "Pick how long you have, and a story prints here." in that row, and the empty space between the printer and the key panel SHALL be closed up.

### 3. The Morning Paper layout

1. AT 1920 px wide THE form column SHALL be wide enough for the place picker to show the full place name.
2. THE top of the form card SHALL stay level with the top of the printer before, during and after printing.
3. THE heading "Order to the composing room" SHALL be 18 px semibold, and the compositor line SHALL be 14 px in the secondary colour with 8 px or more above and below.
4. ON a phone THE foot of the form SHALL have room so that every field scrolls clear of the fixed Print paper bar, and a focused field SHALL be above the bar.
5. ON a phone THE header SHALL keep the Tickertape name as a clear link home when the three links do not fit.
6. EVERY control SHALL be 44 px tall or more, every label SHALL be in sentence case, and spacing SHALL use 4, 8, 12, 16, 24, 32 and 48 px.

### 4. The first screen

1. AT 1920 by 1080, 1440 by 900, 1366 by 768 and 390 wide, THE printer, the top of the receipt preview and the main print button SHALL be inside the first screen without scrolling, before and during printing.
2. ON the Morning Paper at laptop widths THE Print paper button SHALL stay in view next to the printer column, directly under the printer, and not under the long form.

## Request traceability

| Request | Requirement |
| --- | --- |
| ROUND7B item 2: Connect only connects; keys choose, Print story prints; print=now kept | 1.1 to 1.6 |
| Group H items 1, 2: one quiet status row above the printer, one status line | 2.1 to 2.3 |
| Group H items 3, 4, 5, 7, 8: form width and level, headings, phone foot space, home link, 44 px, spacing | 3.1 to 3.6 |
| ROUND7B item 11: printer and print button in the first screen at four sizes | 4.1, 4.2 |
