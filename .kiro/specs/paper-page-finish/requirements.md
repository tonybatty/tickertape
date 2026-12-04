# Requirements: Morning Paper page finish (polish 2, items 1, 4, 7 and 9)

## Introduction

Four small things a visitor notices in the first two minutes on the Morning Paper: the Print paper button while it prints, the words in the masthead boxes, the switches in the dark look, and the form. Item 7 also reaches the Story dispenser's Dark tales lever, because the lever CSS is shared. "Dark look" is the Daily Haunt on the Morning Paper and Dark tales on the Story dispenser.

## Requirements

### Requirement 1: The Print paper button while it prints

1. WHILE a print is running, THE Print paper button SHALL stay fully opaque (computed `opacity` 1, no `filter`) in its normal colours: `#f0a070` in the dark look and `#2b2723` in the light look.
2. WHILE a print is running, THE button SHALL read "Printing" and SHALL show a 3 px strip along its bottom edge whose width is the percent sent of the button width. The strip is `#9a4f24` in the dark look and `#b8924f` in the light look.
3. THE fixed or sticky bar behind the button SHALL NOT blur or show the form behind it at the button's ends: the bar has no `backdrop-filter` and an opaque background.
4. THE button SHALL read "Print paper" again 300 ms after the cut.

### Requirement 4: Words in the masthead boxes

1. EVERY word in the masthead boxes ("No. 338", "PRICE", "ONE PENNY", the weather words) SHALL show in full on 80 mm and 58 mm paper, in both editions.
2. THE text inside a box SHALL be at least 4 dots from the box line on each side (the unit is dots on the paper, measured on the text bitmap inside the box, from the inside of the 1 dot line).
3. THE change SHALL keep the ink limit, black dots only, and the 45 cm fit.

### Requirement 7: Switches in the dark look

1. IN the dark look an on switch SHALL have a `#8f7b52` track and a `#e6cd93` knob on the right.
2. IN the dark look an off switch SHALL have a `#2a272e` track with a 1 px `#3a3540` edge and a `#6d6352` knob on the left.
3. THIS SHALL hold for the Sections list, the Daily Haunt switch and the Story dispenser's Dark tales lever.
4. THE light look switches SHALL stay as they are. Orange stays for Print paper and the story keys.

### Requirement 9: The Morning Paper form

1. "Use my location" SHALL fit on one line and be at least 44 px tall.
2. ON a phone (under 600 px) the button SHALL sit under the place picker at full width, so the picker shows "London, United Kingdom" in full.
3. THE "Sections" heading SHALL have the same computed font size, weight and colour as the Place, To-dos and Note labels. Its help line SHALL be 14 px in the secondary text colour.
4. THE paper length line SHALL be inside the form card, 8 px under the Paper length picker, 14 px in the secondary text colour.

## Traceability

| Requirement | Checked by |
| --- | --- |
| 1.1 to 1.4 | `apps/brief/test/e2e/paper-page-finish.e2e.test.ts` |
| 4.1 to 4.3 | `apps/brief/test/receipt/masthead-boxes.unit.test.ts` |
| 7.1 to 7.4 | `apps/brief/test/e2e/paper-page-finish.e2e.test.ts` |
| 9.1 to 9.4 | `apps/brief/test/e2e/paper-page-finish.e2e.test.ts` |
