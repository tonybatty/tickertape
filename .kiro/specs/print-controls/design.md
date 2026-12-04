# Design: Print controls and the first screen

## Parts

- `kit/web/src/vue/use-printing.ts`: `connectOnly(anyDevice)` finds the device and holds it, never sending a byte. `print()` then sends to it. The old `connect()` that printed is removed. See the printer-settings spec.
- `apps/stories/src/ui/dock.ts`: the keys become toggles (`aria-pressed`) and a `Print story` button emits `print`. `apps/stories/src/app.ts` keeps `chosen` (default 5) and prints on `print` only.
- `kit/web/src/vue/PrinterRow.ts`: the status row of all three pages. Slots: the status line at the left, the connect part and the Printer line at the right.
- `apps/brief/src/ui/Machine.ts` and `App.ts`: Print paper moves under the printer in the printer column on a wide screen. On a phone it stays the fixed bar.
- CSS only for the layout items: `apps/brief/src/ui/machine.css`, `apps/stories/src/style.css`, `kit/web/src/press.css`.

## Correctness properties

1. **Keys never print.** With a fake printer, pressing each of the three keys starts no job. _Requirements 1.2._
2. **Connect never prints.** A fake USB device receives no `transferOut` after a connect. _Requirement 1.1._
3. **One button prints.** Print story, with the chosen length, starts exactly one job and prints a story of that shelf. _Requirements 1.2, 1.3._
4. **Print now.** An address with `print=now` prints once, with the `shelf` parameter or 5. _Requirement 1.5._
5. **First screen.** At each size the bounding boxes of the printer and the print button lie inside the viewport before and during printing. _Requirements 4.1, 4.2._
6. **Bar never covers a field.** On a phone, after focusing each field, its bottom edge is above the top edge of the bar. _Requirement 3.4._
