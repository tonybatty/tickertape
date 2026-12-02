# Requirements Document: Printer check

## Introduction

A small page for the first real print. It shows what the browser found when the MUNBYN ITPP047 is plugged in, prints a ruler that tells Tony whether the printer is 576 or 512 dots wide, and tests a full cut and a partial cut. It lives in `kit/web/check/`, beside the demo, and uses the existing kit USB Transport, `render` and ESC/POS encode. The research is in `docs/research/munbyn-itpp047-usb.md`. Nothing here has run on a real printer until Tony runs it.

## Glossary

- **Check_Page**: the Vite page in `kit/web/check/`.
- **Device_Report**: the lines the Check_Page shows about one USB device: maker ID, product ID, names, configurations, interfaces and endpoints.
- **Ruler**: a printed test pattern with a mark every 32 dots, each numbered by its dot.
- **Last_Mark**: the highest-numbered mark of a Ruler.
- **Check_Kind**: one of `ruler`, `full-cut`, `partial-cut`.
- **Fake_Usb**: the pretend `navigator.usb` in `kit/web/test/fake-usb.ts`.

## Requirements

### Requirement 1: Show what the browser found

**User Story:** As Tony, I want to see the printer's USB details, so that I can write them down and fix `usb-vendors.ts` if the printer has an ID the kit does not know.

1. WHEN a device is found, THE Check_Page SHALL show its maker ID and product ID as four-digit hex numbers, such as `0x04b8`.
2. WHEN a device is found, THE Check_Page SHALL show every configuration, every interface of it with its number, class, subclass and protocol, and every endpoint of each interface with its number, direction and type.
3. WHEN the browser gives a maker name, a product name, a subclass or a protocol, THE Check_Page SHALL show it. IF the browser does not give one, THEN THE Check_Page SHALL say "not given".
4. THE Check_Page SHALL never show the text `undefined` or `null`.
5. THE Check_Page SHALL show the Device_Report as plain text that can be selected and copied.

### Requirement 2: Find and claim the printer

**User Story:** As Tony, I want the page to find the printer the same way the apps do, so that what works here works there.

1. WHEN Tony chooses "Find the printer", THE Check_Page SHALL find the device with `findDevice` and `anyDevice` false.
2. WHEN Tony chooses "Show all USB devices", THE Check_Page SHALL find the device with `findDevice` and `anyDevice` true. It SHALL be a separate button and never an automatic fallback.
3. IF Tony cancels the chooser, THEN THE Check_Page SHALL say that no printer was chosen, and SHALL say that this is not a fault.
4. IF the browser cannot open or claim the device, THEN THE Check_Page SHALL say that something else on the computer is using the printer, and SHALL give the next steps for Windows, Linux and a second program.
5. THE Check_Page SHALL show a plain sentence for every `FailureReason` and for `no-printer-chosen`, and never raw error text.
6. WHEN a check is sent, THE Check_Page SHALL send it with `createUsbTransport` and the chunk size of `MUNBYN_ITPP047`.

### Requirement 3: The ruler

**User Story:** As Tony, I want a printed ruler, so that I can read the print width off the paper.

1. THE Ruler SHALL have a mark every 32 dots, counted from the left edge, and SHALL print the number of each mark beside it. Mark `n` SHALL sit on dots `n - 2` and `n - 1`, so that mark 576 sits on the last two dots of a 576 dot row.
2. THE Last_Mark SHALL be the largest multiple of 32 that is at most the Ruler's width in dots.
3. WHEN the width is 576, THE Last_Mark SHALL be 576. WHEN the width is 512, THE Last_Mark SHALL be 512.
4. THE Ruler SHALL print at the width Tony chose, 576 or 512, with 576 chosen at first.
5. THE Ruler SHALL carry a frame whose left and right sides touch the first and last dot of the row, so that a printer that clips the row shows no right side.
6. THE Ruler SHALL carry two lines of text: the width that was sent, and "the last number you can read is the width".
7. THE Ruler SHALL be one Bitmap drawn with `createBitmap`, `fillRect` and `blit` from `@tickertape/core`, with text from the kit's `layout` and `render`, and sent as ESC/POS raster bytes with `escposDriver`.

### Requirement 4: The cut tests

**User Story:** As Tony, I want a full cut test and a partial cut test, so that I know which cut commands this printer obeys.

1. WHEN Tony chooses "Test full cut", THE Check_Page SHALL send one slip with a label that names the command `GS V 0`, and the bytes SHALL end with `1D 56 00` and hold no `1D 56 42`.
2. WHEN Tony chooses "Test partial cut", THE Check_Page SHALL send two slips with labels, with `GS V 66 0` (`1D 56 42 00`) between them, and the bytes SHALL end with `GS V 1` (`1D 56 01`).
3. THE labels SHALL tell Tony what the paper should look like after the cut.
4. THE Check_Page SHALL not change `MUNBYN_ITPP047` or any exported profile. A partial cut test uses a copy with `cutter` set to `partial`.

### Requirement 5: Limits

1. THE Check_Page SHALL add no new part to the kit. It SHALL use `findDevice`, `createUsbTransport`, `splitChunks`, `withPrintWidth`, `toEscposProfile`, `MUNBYN_ITPP047`, `escposDriver`, `layout`, `render` and the bitmap functions that exist.
2. THE only change to kit source SHALL be optional fields on the `UsbLike` types, so that the Device_Report can name a subclass, a protocol and the names. Every existing caller and test SHALL stay as it is.
3. Tests SHALL use the Fake_Usb and never a real device, a browser or the network.
4. THE Check_Page build SHALL fetch nothing from another site.

### Requirement 6: Run it

1. THE root and `kit/web` `package.json` files SHALL each have `check:dev` and `check:build` scripts. `check:dev` SHALL start the page on `127.0.0.1`.
2. THE built page SHALL work from any folder, with a relative base.

### Requirement 7: Words

1. THE Check_Page SHALL follow `.kiro/steering/writing-style.md`: British English, short sentences, no em dashes, labels that name the action.
2. THE Check_Page is a developer tool, so it MAY show IDs and class numbers. It SHALL still show no raw error text.

### Requirement 8: Paper trail

1. THE spec's last task SHALL write `records/2026-12-02-first-print-prep.md`.
2. THE work SHALL add `kit/web/docs/first-print-checklist.md` of fewer than 60 lines, in numbered steps, and `docs/research/munbyn-itpp047-usb.md`.

## Traceability

| Tony's ask | Requirement |
| --- | --- |
| Show maker and product IDs, configurations, interfaces with class, subclass and protocol, endpoints with direction and type | 1.1, 1.2, 1.3 |
| Print a ruler that says 576 or 512 | 3.1 to 3.7 |
| Two buttons: full cut and partial cut | 4.1, 4.2 |
| Use the existing Transport, render and ESC/POS encode; add no new part | 2.6, 3.7, 5.1 |
| Tests use the fake USB device | 5.3 |
| Test proves the last mark is 576 for 80 mm and 512 for the 512 setting | 3.3 |
| `check:dev` and `check:build` | 6.1 |
| One-page checklist under 60 lines | 8.2 |
