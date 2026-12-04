# Requirements: Printer settings in plain view, chosen automatically

Groups E and ROUND7B-REQUEST.md item 3. The printer is connected from the first paint, its paper is recognised or asked once, and the choice is remembered. This amends browser-printing and polish-details where they describe a collapsed "Printer settings" disclosure.

## Requirements

### 1. Connect from the start

1. IN a browser with USB printing (Chrome and Edge on a computer or an Android phone), THE button "Connect a printer" SHALL show from the first paint, beside the printer, on all three pages.
2. WHEN the connection is made, THE button SHALL be replaced by the printer's name, a green state light and the word "Connected". Printing SHALL then go to the real printer.
3. A connection SHALL NOT print (print-controls spec).
4. AFTER a print on the screen THE page SHALL keep the short hint that the receipt can also go to a real printer.

### 2. The plain line

1. ON all three pages THE line "Printer: 80 mm paper, 576 dots" SHALL show with a "Change" control beside it. The collapsed "Printer settings" disclosure SHALL be gone.
2. "Change" SHALL open the paper and width pickers (`PaperPicker`).

### 3. Known printers

1. THE kit SHALL hold ONE list of known printers in `kit/web/src/known-printers.ts`: name, USB vendor and product IDs, paper in mm and width in dots.
2. WHEN a printer connects, THE page SHALL read its `vendorId` and `productId` and look them up in that list.
3. WHEN the printer is known, THE page SHALL set its paper and width at once and show "Recognised: MUNBYN ITPP047, 80 mm".
4. THE MUNBYN ITPP047 entry SHALL cite its source. WHEN no reliable source for its USB IDs exists, THE entry SHALL be marked TODO for Tony, and the printer SHALL still be recognised by the manufacturer or product name the device reports, else the unknown flow SHALL cover it.

### 4. Unknown printers

1. WHEN the printer is not known and has no remembered choice, THE page SHALL ask "Which paper is in your printer?" with 58 mm and 80 mm, before the first print to it.
2. THE page SHALL offer an optional "2 cm width test" that prints a short strip marking both edges of the print area. It SHALL print only when pressed.
3. THE choice SHALL be remembered per printer, under the key `vendorId:productId` in four hex digits each, on the device (`localStorage`), under the prefix `tickertape.printer.`. That key has no app name, so every page on one origin reads and writes the same memory. A later connection of the same printer SHALL use it without asking.
4. A storage that throws or holds a bad value SHALL give "ask", never an error.

### 5. One printer setting for all pages (morning fix 1e)

1. THE paper size and print width SHALL be one setting, saved under `tickertape:printer:1`, for the site, the Story dispenser and the Morning Paper. Changing it on any page SHALL change it for every page. See browser-printing, Requirements 4.6, 4.10 and 4.11.
2. A change SHALL take effect at once and be remembered. There SHALL be no Save or Apply step.
3. A page already open in another tab SHALL use the new value the next time it prints.
4. WHEN no shared setting exists and an older per-page one is saved, THE setting SHALL be carried over (the Morning Paper's first, then the Story dispenser's), and the older keys SHALL be removed.

## Request traceability

| Request | Requirement |
| --- | --- |
| Group E items 1, 2: Connect a printer from the first paint; name, green light, Connected | 1.1, 1.2 |
| Group E item 3: keep the hint after an on-screen print | 1.4 |
| ROUND7B item 3: Printer line with Change, no disclosure | 2.1, 2.2 |
| ROUND7B item 3: USB IDs, one known-printer list, Recognised line | 3.1 to 3.4 |
| ROUND7B item 3: ask the paper, 2 cm width test, remember per printer | 4.1 to 4.4 |

## Amended by front-exit-printer (4 December 2026)

Requirement 1.4 (the hint after an on-screen print) is now the line "Printed on screen. Connect a printer to print it on paper." with a clear Connect a printer button next to it. See `.kiro/specs/front-exit-printer/requirements.md`, requirements 3 and 4.

## Amended by calm-row (4 December 2026)

The Printer line and the Change button are gone from the row. A settings button with a gear, named "Printer settings", opens a panel with the paper size and print width. The row is as wide as the printer. See `.kiro/specs/calm-row/requirements.md`, requirements 3 and 4.
