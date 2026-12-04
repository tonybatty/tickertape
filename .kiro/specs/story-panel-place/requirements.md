# Bugfix requirements: the Story dispenser's key panel never covers the printer

## Current behaviour

On a computer between 601 and 1279 px wide, the key panel ("How long do you have?" with Print story) sits under the printer before the first print. Once paper is out it is fixed to the foot of the window, over the printer area and the receipt. Measured on master `30a635c` at 1024 wide: the panel box ran from 528 to 752 px, across the paper. Tony reported it as the box with the buttons overlapping the printer.

## Expected behaviour

1. WHEN the window is 601 to 1279 px wide THE key panel SHALL stand above the printer, in the page, before, during and after a print, and SHALL NOT move when Print story is pressed. This amends print-controls requirement 2.3 and panel-and-status requirement 1 for that range.
2. AT every width THE key panel SHALL NOT overlap the printer body or the status row, and above 600 px it SHALL NOT overlap the paper.

## Unchanged behaviour

- From 1280 px wide the panel stands beside the printer (panel-and-status spec).
- On a phone (600 px and below) the panel stays fixed at the foot, as now; it never covers the printer body.
- The panel's contents, the length choice, Print story and every other control are unchanged.
