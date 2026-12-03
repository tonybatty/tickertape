# Requirements: The Morning Paper page in the machine look

Round 6, part 5. Changes `apps/brief` only (`index.html`, `src/ui/*`, `src/main.ts`, `src/site.ts`, the CSS) and its tests. The receipt, `kit/web` press files, `apps/stories` and `site` are not touched. Round 5's feed, slot and cut behaviour, the print=now mode and the fallback note stay.

## Requirements

1. **Frame.** The page shall show the shared `FrameHeader` (current page "paper") and a small footer that carries the build stamp. The "More from Tickertape" link shall not be on the page.
2. **Title.** The page title shall be "The Morning Paper", or "The Daily Haunt" while the Haunt is on, in Grenze Gotisch at 48 px, centred. The introduction shall be centred, 16 px, secondary colour, at most about 60 characters a line. "Today's paper is for London." shall be 14 px, medium weight, secondary colour.
3. **Layout.** On a laptop the form column shall be 400 px on the left and the printer on the right, 48 px apart, and the printer column shall stay in view while the form scrolls. On a phone the page shall be one column, form first, then the printer, and no box inside the page shall scroll.
4. **Order card.** The form shall be one enamel card: 24 px padding, 20 px radius, soft shadow, no border. Its heading "Order to the composing room" shall be 18 px semibold, left aligned, with the compositor line at 14 px secondary. Parts shall be separated by a hairline with 16 px above and below. Labels shall be 13 px semibold secondary text above their fields.
5. **Fields.** Fields shall be 40 px tall, 10 px radius, field colour, hairline border, a faint inner shadow and 15 px text. The note shall be a full-width text area and the paper length a full-width list.
6. **Place and to-dos.** The city list shall fill its row beside a secondary "Use my location" button. Each to-do shall be a field filling the row with a quiet "Remove" text button (secondary colour, accent on hover). "Add a to-do" shall be a full-width dashed-outline button.
7. **Daily Haunt row.** The label shall be on the left and the brass lever on the right. The switch keeps its role, its name "Daily Haunt" and its keyboard use (Space and Enter). No On or Off word shall be beside it; the lever shows the state.
8. **Print paper.** "Print paper" shall be the page's one primary button, full width under the form card, 60 px tall, 18 px bold, 14 px radius, in the primary key colours with a 4 px edge. On a phone it shall be fixed to the foot on a lightly blurred, translucent strip of the desk colour.
9. **Before printing.** The printer shall stand empty with "The press is waiting. Press Print paper, and the paper comes out here." centred under it in 15 px secondary text, readable at 4.5 to 1 in both looks. The printer status line and the paper size and print width lists shall sit below it as a quiet centred 14 px row.
10. **No fits list (amended in round 7, group G).** The page shall not show a "What fits on the paper" heading or a per-part list. The line with the paper length, and the over-budget line when it applies, stay as 14 px secondary text with no heading.
11. **Look.** The page shall set `data-look` on the root: dark while the Daily Haunt is on, light otherwise. Neither look shall change what the app opens with.
12. **Printing.** The page shall not scroll by itself while a job prints. Once the cut has finished the paper frame (laptop) or the page (phone) can be scrolled, and the whole receipt is reachable. Print=now, the fallback note and the feed, slot and cut of round 5 shall keep working.

## Unchanged

What prints, the form's behaviour and every setting key, `usePaper`, the build stamp's element (`[data-build-version]`), the deploy check's links.
