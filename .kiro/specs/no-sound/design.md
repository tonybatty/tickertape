# Design: No sound

## Parts removed

- `kit/web/src/vue/printer-sound.ts` and `kit/web/src/sound-params.ts`.
- The `sound` prop of `ScreenPrinter`, the `sound` option of `usePrinting`, the `soundOn` and `soundOff` words in `PRESS_TEXT`, and the `.tt-press-sound` rules in `kit/web/src/press.css`.
- The `sound: false` option the site passed, and `site/scripts/sound-shots.ts`.
- The tests `printer-sound.unit.test.ts`, `sound-hooks.unit.test.ts` and `sound-params.unit.test.ts`, and the plate cases in the press control, press css, press slot, controls and Story slot tests.

## Correctness properties

1. **No audio.** With a fake `AudioContext` installed on `globalThis`, a full screen print (every step and the cut) creates none. _Requirement 2.1._
2. **No control.** The rendered ScreenPrinter has no element with a class or text naming sound, and its children are the paper, reader text, band, lamp, then the tear buttons. _Requirements 1.1, 1.2._
3. **No code.** No source file under `kit`, `apps`, `site` names `AudioContext`. _Requirement 2.2._
