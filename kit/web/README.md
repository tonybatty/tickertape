# @tickertape/web

Browser printing for Tickertape. It draws a receipt on the page as a paper slip, and sends the same bytes to a USB receipt printer when the browser can.

## Entries

- `@tickertape/web`: the core. Plain TypeScript with no framework and no DOM. It holds the job machine, the profiles, the Screen_Printer, the USB Transport and the views that decide what to show.
- `@tickertape/web/dom`: the few lines that touch a canvas, a download, `localStorage`, `navigator.usb` and `matchMedia`.
- `@tickertape/web/vue`: the ten Controls and the `usePrinting` hook. `vue` is an optional peer dependency.

## The ten Controls

In priority order. The last one is cut first.

1. `ScreenPrinter`
2. `PrintButton`
3. `PrinterConnect`
4. `PrinterStatus`
5. `BrowserNote`
6. `ErrorNotice`
7. `SavePng`
8. `SaveBytes`
9. `PaperPicker`
10. `DevRuler`

The first six are the safe minimum. Take them and stop if time is short.

Each Control is a `defineComponent` with a render function and no template. It forwards props and events. A plain function in the core decides what it shows.

## Quick feed

The paper feeds out fast on screen, at 2400 dots a second, so a long story takes a few seconds. One tap on the paper ends the feed at once. The `ScreenPrinter` Control emits `skip` for the tap, and `usePrinting` turns it into `finishFeed()`. The tap changes how the slip is drawn and nothing else. The bytes and the job result stay the same. When a USB printer is in use, `finishFeed()` does nothing.

The device's reduced-motion setting skips the feed too. Pass `reducedMotion: browserReducedMotion` from `@tickertape/web/dom` to `usePrinting`. The text copy for screen readers is there before the paper moves and stays whole.
