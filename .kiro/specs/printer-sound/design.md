# Design: Printer sound, off by default

## Parts

- `kit/web/src/sound-params.ts` (new, pure): `stepSound(blackShare, waitMs)` returns `{ durationMs, freqHz, bandHz, gain, hissHz, hissGain, fadeInMs, fadeOutMs }`; `CUT_SOUND` holds the whirr and clack numbers. No page, no clock.
- `kit/web/src/vue/printer-sound.ts` (new): `createPrinterSound({ storage?, audio? })` returns `{ enabled: Ref<boolean>, toggle(): boolean, step(share, waitMs), cut() }`. `audio` is a function that returns an AudioContext-like object, by default `globalThis.AudioContext`. `printerSound` is the shared instance, made on first use with no storage; `usePrinting` gives it the page's storage with `useStorage(o.storage)`. `ScreenPrinter` with `sound: false` draws no plate (the site). It holds the only `AudioContext`. Every call is wrapped so a missing or failing audio does nothing.
- `kit/web/src/screen-printer.ts`: new option `onStep?(share, waitMs)`, called right before each feed wait of a step that is not skipped.
- `kit/web/src/vue/use-printing.ts`: option `sound` (default `printerSound`). Passes `onStep` to the screen printer and calls `sound.cut()` when a screen job reaches `done`.
- `kit/web/src/vue/ScreenPrinter.ts`: prop `sound` (default `printerSound`), the `button.tt-press-sound`, and its text in `PRESS_TEXT` (`soundOff`, `soundOn`).
- `kit/web/src/press.css`: the plate, at `left: 24px`, `top: 16px`, and at `bottom: 20px` in the window.

## The sound

Each sound is an oscillator or a noise buffer, through its filter, into a gain node: 0 to peak over 4 ms, hold, peak to 0 over the last 12 ms. The buzz oscillator is a sawtooth at `freqHz`, band-passed at 1,400 Hz. The hiss is a looped white-noise buffer through a high-pass at 3,000 Hz. The whirr ramps 180 to 240 Hz in 220 ms. The clack starts 250 ms after the whirr. A step shorter than 16 ms is not played: the fades would not fit.

shortcut: the buzz volume is 5 percent of full for every step, and the 2 to 5 percent hiss is separate. If it sounds too loud on a real speaker, change `BUZZ_GAIN` in one place.

## Correctness properties

1. **Frequency.** `freqHz` is 950 at share 0, 570 at share 1, and falls with the share. _Requirement 2.2._
2. **Duration.** `durationMs = min(250, 0.85 * waitMs)` for any wait. _Requirement 2.1._
3. **Gain.** The buzz gain is 0.05. The hiss gain is 0.02 at share 0 and 0.05 at share 1, rising with the share. A share outside 0 to 1 is clamped. _Requirements 2.2, 2.3._
4. **Fades.** The fades are 4 ms and 12 ms, and a sound shorter than their sum is dropped. _Requirement 2.4._
5. **Cut numbers.** Whirr 220 ms, 180 to 240 Hz, low-pass 900 Hz, 0.06. Clack at 250 ms, 60 ms, band 900 Hz, 0.35. _Requirements 3.1, 3.2._
6. **Off is silent.** With the setting off, `step` and `cut` never call the audio factory. _Requirement 4.1._
7. **No audio is no error.** A missing factory, a factory that throws and a context whose methods throw all leave `step`, `cut` and `toggle` returning normally. _Requirement 4.2._
8. **Remembered.** Toggling on writes `on` and a new instance on the same storage reads on; a missing, empty or other value reads off; a storage that throws reads off. _Requirement 1.5._
9. **First press resumes.** Toggling on creates the context and calls `resume()` when the context is suspended. _Requirement 1.4._
10. **Plate.** The Control has the plate after the lamp, the label follows the setting, a tap on the paper adds no button, and the plate is present while `window` is on and with no job. _Requirements 1.1, 1.2, 1.6 to 1.8, 1.10._
11. **Hooks.** The screen printer calls `onStep` once per waited step with that step's black share, and not after a skip. `usePrinting` calls `sound.cut()` once when a screen job is done, also with reduced motion, and never for a failed job. _Requirements 2.1, 3.3, 4.3._
12. **CSS.** The plate uses the lamp's font, `--tt-printing` while on, and sits at the bottom in the window, with a 44 px hit area. _Requirements 1.3, 1.6, 1.9._
