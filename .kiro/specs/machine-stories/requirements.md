# Requirements: The Story dispenser in the machine look

Round 6, part 4. Changes `apps/stories` only (page, style, tests). Receipt documents and what prints on paper do not change. Round 5's printing rules (timing, stepped feed, knife cut, one scroll before the paper starts, no scrolling while it prints) stay. The shared frame (`machine-frame`) and the printer (`machine-printer`) are used as built.

## Requirements

1. **Header and footer.** The page shall show the shared header (Tickertape name linking to the site; Site, Story dispenser, Morning Paper links; the Story dispenser link current) and the shared footer with the build stamp. The "Back to Tickertape" link and the stamp in the page head shall go. The name and the links shall share one top edge.
2. **Title.** Under the header the page shall show "Story dispenser" in Grenze Gotisch, centred, 48 px (40 px on a phone), and under it, centred in 16 px secondary text, "Pick how long you have. A story comes out of the slot."
3. **Printer.** The printer shall stand centred, 640 px wide (`--tt-printer-w`), with the paper 520 px wide (`--tt-paper-w`) where the window allows, and no card or frame around it.
4. **Waiting.** Before a story prints, no blank slip shall hang out of the slot. "Pick a shelf to print a story." shall sit 16 px under the printer, centred, 16 px secondary text. "Printer settings" shall sit under it as a small centred 14 px disclosure.
5. **No scene.** The wooden blocks, the plank and the scene shall not exist.
6. **No cover.** While a story prints nothing shall sit above the printer: no cover picture and no title. The `Cover` component and story-pictures property 8 shall go. The receipt carries the picture and the title.
7. **Key panel.** One card shall be fixed 16 px above the bottom of the window, 640 px wide (the window less 24 px on a phone), 20 px radius, hairline edge (text colour at 16 percent), soft shadow, enamel flat colour, no ring, sheen or screw. Padding: 16 px top, 20 px sides and bottom (12 px on a phone).
8. **Top row.** The heading "Print a story" on the left, 18 px semibold (16 px on a phone). On the right the Dark tales switch: its name "Dark tales" 15 px semibold, then the 48 by 26 px lever, then the word "On" or "Off" in 15 px (main colour on, secondary off). The whole segment is the press target. The switch shall be announced as role switch named "Dark tales". The state word shall not be part of the name. The line "On: dark tales first." or "Off: any story can come out." shall be hidden from sight and available to screen readers.
9. **Keys.** Below, 14 px under the top row, three equal keys 12 px apart in the primary key colours (light #2b2723 on #f6f1e6, edge #0e0c0b; dark #f0a070 with #1d1006, edge #8c4f2a), 64 px tall (56 px on a phone), 14 px radius. The number is 28 px bold and "minute" or "minutes" 16 px semibold (13 px on a phone) at 85 percent opacity, side by side (stacked on a phone). Hover brightens by about 12 percent. Press sinks 3 px and the edge shrinks to 1 px. Names stay "Print a 1 minute story", "Print a 3 minute story", "Print a 5 minute story". A press prints at once.
10. **Room.** The page shall end with 184 px of space under its last line (before the footer), so nothing is hidden behind the panel.
11. **Notices.** The offer, failure and browser notices shall be rounded field-coloured panels with a 3 px accent edge on the left.
12. **Look.** The page root shall carry `data-look="dark"` while Dark tales is on and `data-look="light"` otherwise, and shall change at once when the switch changes. The state the app opens in (Dark tales on, the stored choice) shall not change.
13. **Printing.** Before the paper starts the page may scroll once so that the whole printer is above the key panel with 12 px to spare. After that the scroll shall not change until the cut ends. After the cut the page shall be scrollable and the paper shall sit centred within 2 px at 390 px wide.
14. **Focus and order.** Tab shall go through the header (name, then links) before the page. Every control shall show the brass focus ring of the shared frame.
15. **Reduced motion.** Nothing shall move or fade with reduced motion.
16. **Colours.** Every text and background pair of the page shall have a contrast of at least 4.5 to 1 in both looks, taken from the `--tt-*` tokens.

## Unchanged

Every button, switch and field does what it did. Print now (`print=now`), the printer settings, the offer choices, the memory of seen stories, and the service worker.

## Tests that pinned the old design, changed through this spec

| Old check | Change |
| --- | --- |
| keys "are condensed type on wood, with a thick edge" (`keys.browser.test.ts`) | Rewritten for the plain key panel: heading, Dark tales row with the state word, three primary keys. |
| "fills the screen as a scene" and "the scene leaves when a story prints, and the cover still shows" (`polish-layout.browser.test.ts`) | Rewritten: printer centred 640 px, no blocks, no cover, nothing above the printer while printing. |
| The two "empty black bar" checks (`polish-layout.browser.test.ts`) | Replaced by: no slot bar in the panel. |
| "Version and way home" (`dispenser.browser.test.ts`, `build.property.test.ts`) | Checks the header's Tickertape link and the footer stamp. |
| Property 8 "The cover shows the picture and the title" (`receipt.picture.unit.test.ts`) | Removed with the cover. |
| "page stands still while the slip feeds", "only the scroll follows the paper" (`feed.browser.test.ts`) | Boxes still do not move. The scroll does not change while printing, and the page scrolls after the cut. |
| Tab order top to bottom (`a11y.browser.test.ts`) | Header name and links on one top edge. |
| Phone check that the paper is whole and centred (`layout.browser.test.ts`) | Measured after the cut has finished. |
| Artifact check "address outside the base" (`kit/deploy/src/artifact.ts`, `artifact.check.property.test.ts`) | An app page may link to the other app's base, for the header. Other outside addresses are still reported. |
| Prove test waits for `button:has-text("Print a 5 minute story")` (`tools/prove/test/prove.browser.test.ts`) | Waits for `button[aria-label=...]`, because the key's words are `aria-hidden`. |
| Palette test (`theme.property.test.ts`) | Reads the `--tt-*` tokens of the light look. |
| Dock render checks (`ui.dock.unit.test.ts`, `ui.render.property.test.ts`, `app.wiring.unit.test.ts`) | Follow the new Dock markup. |
