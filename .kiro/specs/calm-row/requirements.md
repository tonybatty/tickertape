# Requirements: One calm row above the printer

## Introduction

Morning fix 1g (`MORNING-1C-REQUEST.md`). The row above the printer on all three pages (`kit/web/src/vue/PrinterRow.ts`, `kit/web/src/press.css`) holds four things across the page: the status line with a connect prompt, the Connect a printer button, "Printer: 58 mm paper, 384 dots" and a Change button. This spec makes it one calm row.

It amends `printer-settings` (the Printer line and Change button become a settings button) and `panel-and-status` (the status line shares its row with the controls on a wide screen, and the printer still never moves). It keeps the shared printer setting from 1e, the connect flow, and the receipts.

## Requirements

### 1. The row is as wide as the printer

1. THE row SHALL be exactly as wide as the printer body, with its left and right edges within 1 px of the body's, on the site, the Story dispenser and the Morning Paper, at 1920 and 390 wide, for 80 mm and 58 mm paper.

### 2. Status on the left

1. THE row SHALL show one short status line at its left.
2. AFTER a print on the screen, with no printer connected, THE line SHALL say "Printed on screen." and nothing more. THE words "Connect a printer to print it on paper." SHALL NOT appear.
3. THE other lines SHALL stay short: "Printing, 50%", "Done." and the rest in `kit/web/src/text.ts`.
4. THE line SHALL never be cut with an ellipsis (the rule of `panel-and-status` 2.1 stays).

### 3. Controls on the right

1. THE row SHALL show the Connect a printer button, with its printer icon, and next to it a settings button with a gear icon. THE gear SHALL be an inline SVG with `aria-hidden="true"`, and the button's accessible name SHALL be "Printer settings". Both buttons SHALL be at least 44 px tall, and the settings button at least 44 px wide.
2. ONCE a printer is connected, THE printer's name with the green light SHALL replace the Connect button, as now. THE settings button stays.
3. THE text "Printer: N mm paper, N dots" and the Change button SHALL NOT be in the row.

### 4. Printer settings

1. PRESSING the settings button SHALL open a panel next to it. THE button SHALL carry `aria-expanded` and `aria-controls`. PRESSING it again, or Escape, SHALL close the panel.
2. THE panel SHALL hold the paper size and the print width. THE paper size SHALL be named in plain words ("58 mm paper", "80 mm paper"). Dot counts SHALL NOT be shown outside the panel.
3. A CHANGE in the panel SHALL set the shared printer setting from 1e, as the old pickers did, and the printer on the page SHALL change size to match.

### 5. A phone

1. ON a screen 600 px wide or less, THE row SHALL be at most two lines: the status first, the two controls second.

### 6. The printer does not move

1. THE row SHALL have a fixed height, so the printer's box is the same for every status, before, during and after a print.

## Requirements traceability

| Request | Requirement |
| --- | --- |
| Row exactly as wide as the printer body | 1.1 |
| Left: one short status, "Printed on screen." | 2.1 to 2.3 |
| Never cut text | 2.4 |
| Right: Connect and a gear named "Printer settings" | 3.1 |
| Connected name with green light as now | 3.2 |
| Remove Printer line and Change | 3.3 |
| Paper size and width inside settings, plain words | 4.1, 4.2 |
| Shared setting keeps working | 4.3 |
| Phone: two lines at most | 5.1 |
| Printer does not move | 6.1 |

## Amendment, 4 December 2026 (Tony's ruling)

7. THE Story dispenser's idle status SHALL read "Pick a length, then Print story." This replaces the words of print-controls requirement 2.3 ("Pick how long you have, and a story prints here."). The longer line needed three lines beside the two controls on Linux (GitHub run 47365284128), so for a short time the Story dispenser put its status on its own line above the controls (`57fdd45`). With the shorter line the calm row stays one line on a computer on all three pages, as requirement 1 asks, and that separate layout is removed.
