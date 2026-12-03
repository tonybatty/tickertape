# Requirements: Printer sound, off by default

The on-screen press can make the sound of a receipt printer: a buzz for each feed step, a whirr and a clack for the cut. It is off until the visitor turns it on. Nothing here changes a receipt document or what prints on real paper (ROUND5-REQUEST.md, group C, part 6; ROUND6-REQUEST.md).

## Requirements

### 1. The plate

**User story:** A visitor who wants to hear the printer presses a small plate on the machine, and the machine remembers the choice.

1. THE ScreenPrinter Control SHALL draw a small plate, a `button` with class `tt-press-sound`, on the left of the printer body, in the place the lamp has on the right.
2. THE plate SHALL read `SOUND OFF` when sound is off and `SOUND ON` when it is on, and SHALL carry `aria-pressed` with the same state.
3. THE plate SHALL be styled like the status lamp: 11 px semibold, same inset, the `--tt-*` tokens, in the light and the dark look. WHILE sound is on, it SHALL use the amber `--tt-printing` colour.
4. WHEN the visitor presses the plate, THE sound setting SHALL switch, and WHEN it switches on, THE AudioContext SHALL be created or resumed in that same press.
5. THE setting SHALL be kept in `localStorage` on this device, through the storage the page gives `usePrinting` (the kit itself names no storage), and SHALL be off when nothing is stored, when the stored value is not `on`, or when storage is missing or refuses.
6. THE plate SHALL stay visible, at the same place relative to the body, while the press is a window and while a job prints.
7. WHERE a page has no controls and keeps no storage (the site, site spec Requirement 4.4), THE page MAY pass `sound: false`, and THE Control SHALL then draw no plate.
8. THE plate SHALL work with reduced motion. It SHALL NOT be a tear button, and a tap on the paper SHALL NOT add or remove it.
9. THE plate SHALL be a 44 px hit area, with the visible plate inside it.
10. THE Control's children SHALL be the paper, the reader text, the band, the lamp, the sound plate, then the tear buttons.

### 2. The sound of a feed step

1. FOR each feed step the screen printer draws after a wait, one buzz SHALL play, lasting 85 percent of the step's wait and at most 250 ms.
2. THE buzz SHALL be a sawtooth at 950 Hz on a blank step, falling in a straight line with the black share to 570 Hz on a solid black step, through a band-pass at 1,400 Hz, at 5 percent of full volume.
3. UNDER it, a hiss of white noise through a high-pass at 3,000 Hz SHALL play at 2 percent of full on a blank step, rising to 5 percent on a black step.
4. EACH sound SHALL fade in over 4 ms and out over 12 ms.
5. THE step and its parameters SHALL come from one pure function of the black share and the wait.

### 3. The sound of the cut

1. WHEN a screen job ends in `done`, a square whirr of 220 ms SHALL play, rising from 180 Hz to 240 Hz through a low-pass at 900 Hz, at 6 percent.
2. 250 ms after the whirr starts, a 60 ms clack of white noise through a band-pass at 900 Hz SHALL play at 35 percent.
3. THE cut sound SHALL play with reduced motion too.

### 4. Quiet when it should be

1. WHILE sound is off, no AudioContext SHALL be created and no sound SHALL play.
2. WHEN `AudioContext` is missing or throws, THE press SHALL carry on with no error, shown or thrown.
3. A feed that is skipped by a tap SHALL play no more step sounds.

### 5. Where the code lives

1. THE sound code SHALL live in `kit/web`: the pure parameter functions in `src/sound-params.ts`, the browser binding in `src/vue/printer-sound.ts`. Nothing SHALL be added to `kit/core`, and the source scan of `kit/web` SHALL still pass.
2. THE three pages SHALL need no change: `usePrinting` and `ScreenPrinter` find the same setting.
3. THE `createScreenPrinter` option `onStep(share, waitMs)` SHALL be the only new hook in the screen printer, and SHALL change no byte, row or result.

## Traceability

| Request | Requirement |
| --- | --- |
| Plate left, styled like the lamp, SOUND OFF / ON, amber | 1.1 to 1.3 |
| Remembered on this device, never on until turned on | 1.5 |
| Plate stays while printing, works in reduced motion | 1.6, 1.8 |
| Feed-step buzz and hiss | 2.1 to 2.5 |
| Cut whirr and clack | 3.1 to 3.3 |
| First press starts the sound | 1.4 |
| No sound code in the page-free core | 5.1 |
| Children list and tap test updated | 1.10 |
| No error without AudioContext, none when off | 4.1, 4.2 |
