# Requirements: Paper calm (finish-up group 2)

Both editions of the paper (the Morning Paper and the Daily Haunt) at 80 mm and 58 mm. Source: Tony's finish-up request, group 2. This spec replaces the default length of spec `fix-default-length` (35 cm) with 45 cm, and replaces the pixel digits of the sudoku in spec `morning-paper`.

## Glossary

- **Rule**: any horizontal rule or box line the paper draws, measured as a row of ink across the whole content width.
- **U**: the unit of the spacing rhythm, 8 dots. All gaps are multiples of U. `apps/brief/src/receipt/broadsheet/rhythm.ts` is the only place they are set.

## Requirements

1. WHEN the paper draws a Rule, THE paper SHALL leave at least 1 U of blank dots between the Rule and the nearest ink above, and between the Rule and the nearest ink below.
2. THE paper SHALL set every gap from the one set of constants in `rhythm.ts`: 1 U inside a ruled section, 2 U between sections.
3. THE paper SHALL draw one Rule above each section title, not two, and one thin Rule under the masthead's date line, not a second double one.
4. THE Dark Hours and the Moon SHALL NOT print a line saying they were worked out on this device.
5. THE weather and news credit lines SHALL stay, set smaller (15 dots) than the reading text (19 dots), in italic, centred.
6. WHEN a to-do stub is printed, in either edition, THE stub SHALL show all its words in text at least 44 dots in size, with 3 U of paper above and below the words, and at least 2 U of blank dots between the words and each tear line. The words and the ink limit are unchanged.
7. THE sudoku digits SHALL be set in the kit's sturdy face, at least 12 dots tall at 58 mm and at 80 mm, with at least 5 dots to the lines above and below. The sudoku date SHALL stay in the kit's headline face.
8. THE default paper length SHALL be 45 cm. THE choices SHALL keep 35. A saved choice SHALL still be read.
9. WHEN the length is 45 cm, on a day with weather and news, THE Morning Paper and the Daily Haunt at 80 mm SHALL keep every section that has data, including the card (Haunt), the riddle and the saying (Morning Paper), and SHALL NOT shorten the sudoku.
10. IF the paper must cut a section for length, THEN THE paper SHALL cut "On this day" before any other.
11. WHEN the length is 35 cm, THE paper SHALL stay within 35 cm.
12. THE paper SHALL stay within the ink limit and use black dots only.
13. THE story receipt's credit line SHALL be centred inside the margin the pictures keep.

## Traceability

| Tony's item (finish-up 2) | Requirement |
|---|---|
| 2.1 no text touches a rule | 1, 2 |
| 2.2 more white space, fewer doubled rules, one rhythm | 2, 3 |
| 2.3 remove worked-out lines, keep quiet credits | 4, 5 |
| 2.4 bigger stubs, tear room | 6 |
| 2.5 sudoku type | 7 |
| 2.6 45 cm default, cut On this day first | 8, 9, 10, 11 |
| 2.7 design pass | 3, 12, 13 and the record's list of fixes |
