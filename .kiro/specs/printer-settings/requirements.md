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
3. THE choice SHALL be remembered per printer, under the key `vendorId:productId` in four hex digits each, on the device (`localStorage`). A later connection of the same printer SHALL use it without asking.
4. A storage that throws or holds a bad value SHALL give "ask", never an error.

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
