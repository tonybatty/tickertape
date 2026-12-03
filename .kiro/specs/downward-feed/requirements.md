# Requirements: The paper feeds downward and nothing flips

The printer stays where it is and the paper pushes down out of the slot, in reverse order on the screen, so the finished receipt reads top to bottom with nothing moving at the end (ROUND7-REQUEST.md, group B). This spec amends press-slot, press-feeding and press-on-screen: the press window (the printer moving to the foot, the paper rising, the flip back) is removed.

## Requirements

### 1. The printer stays

1. THE printer SHALL stay at the top of the paper area under the page title before, during and after a print. ITS position SHALL NOT change.
2. THE paper SHALL push down out of the slot: the newest line is at the slot and earlier lines move down.
3. THE screen drawing SHALL feed rows in reverse order: the bottom of the receipt first, the masthead last, right under the printer. WHEN the print ends THE receipt on screen SHALL be the finished receipt, top to bottom, with nothing moving, jumping or flipping.

### 2. The page

1. THE page SHALL grow as the paper gets longer and SHALL NOT follow the paper.
2. WHEN a print starts and the printer is out of view (the Morning Paper on a phone), THE page SHALL scroll once, smoothly, so the printer is at the top of the screen, and never again during that print.
3. THERE SHALL be space under the receipt so its end clears the fixed bars (the Story dispenser's key panel, the phone Print paper bar).

### 3. Fit

1. THE drawn receipt SHALL scale down to the column width, keeping its proportions, on every page (at 390 wide no wider than its column). THE printer SHALL scale with it.

### 4. Kept

1. THE feed SHALL keep its steps of 32 rows, the 70 ms floor and the slow-down on black.
2. THE cut SHALL happen at the slot with the knife line. THE jolt SHALL move the paper only, never the printer, and never lift it above the slot. THE status messages SHALL stay.
3. WITH reduced motion THE finished receipt SHALL appear at once with no feed.

### 5. The real printer

1. WHEN a USB printer is connected THE bytes sent to it SHALL be the document in its normal top to bottom order, unchanged. ONLY the screen drawing is reversed.
