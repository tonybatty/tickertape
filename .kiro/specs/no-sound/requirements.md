# Requirements: No sound

Tickertape makes no sound. The printing sound and its on/off control are removed from every page and from the kit (ROUND7-REQUEST.md, group F). This spec replaces the printer-sound spec. Nothing here changes a receipt document or what prints on real paper.

## Requirements

### 1. No sound control

1. THE ScreenPrinter Control SHALL NOT draw a sound plate or any other sound control. Its children SHALL be the paper, the reader text, the band, the lamp, then the tear buttons.
2. NO page (the site, the Story dispenser, the Morning Paper) SHALL show a sound control.
3. THE kit SHALL NOT keep a sound setting in storage.

### 2. No audio

1. WHEN a receipt prints on the screen, no `AudioContext` SHALL be created at any point of the print, including the cut.
2. THE kit SHALL contain no sound code: no `printer-sound`, no `sound-params`, no `sound` option on `usePrinting` or `ScreenPrinter`.

### 3. Superseded

1. THE printer-sound spec is superseded by this one. Its requirements 1 to 3 no longer apply.
