<!-- Research note, 2026-12-01. Facts marked unverified were not confirmed from a primary source. -->

# Web/JS receipt printing libraries, compared with tickertape

For tickertape I read only `/Users/tony/dev/apps/tickertape/README.md` and `.kiro/specs/{raster-encoding,receipt-document,receipt-layout}/requirements.md`, and only the first ~40 lines of each spec.

Release dates and licences come from the npm registry. GitHub API data (pushed dates, stars) was fetched live where noted. Status, transport and rendering come from READMEs I fetched, except where marked **UNVERIFIED**.

## Libraries

| Library | What it does | Transport | Rendering | Licence | Last release / status |
|---|---|---|---|---|---|
| **ReceiptPrinterEncoder** (`@point-of-sale/receipt-printer-encoder`, formerly `esc-pos-encoder` / EscPosEncoder) | Fluent builder (`.line()`, images, barcodes) that encodes to ESC/POS, StarLine or StarPRNT bytes. | None. Bytes only. Sister libraries move them. | Text commands, plus raster for images. The raster claim is from the README's mention of images, not from reading the code. | MIT | 4.0.1, 2026-09-18. Active. The old `esc-pos-encoder` 3.0.0 (2024-09-21) is superseded. |
| **@point-of-sale/webusb-receipt-printer** | Sends bytes to a USB receipt printer. | WebUSB | Not applicable | MIT | 2.1.0, 2026-09-18. Active. |
| **@point-of-sale/webserial-receipt-printer** | Same, over WebSerial. The description says this can be serial or Bluetooth serial. | WebSerial | Not applicable | MIT | 2.0.0, 2024-09-21. Quiet since then. |
| **escpos-buffer** (grandchef) | Printer object with styles, columns, cutter and drawer. Includes a `WebUSB` connection class. Uses printer-model profiles such as `TM-T20`. | Node buffer or stdout, or WebUSB in the browser | Text commands. Images: **UNVERIFIED**. | MIT | 4.1.0, 2023-07-17. Stale. |
| **node-thermal-printer** (Klemen1337) | Node module for Epson, Star, Tanca, Daruma, Custom and Brother printers. | Server side (Node): network, and others I did not verify | Text commands | ISC per npm. The GitHub API reported MIT. | 4.6.1, 2026-08-18. Active. Pushed 2026-08-24. |
| **react-thermal-printer** (seokju-na) | React components (`Text`, `Row`, `Line`, `QRCode`, `Image`, `Cut`, `Raw`) rendered to a `Uint8Array` of ESC/POS bytes. Epson and Star. | None built in. The README shows WebSerial and a Node TCP socket on port 9100. | Text commands. `Image` is a bitmap with optional Floyd-Steinberg dithering. | MIT | 0.23.0, 2026-10-29. Active. |
| **ReceiptLine** (`receiptline`) | Markdown-like receipt description language. `transform()` outputs printer commands (ESC/POS, StarPRNT and others) or SVG. Works in the browser and Node. Includes a Designer and a Receipt.js SDK. | Library only. Its examples cover TCP, Epson Server Direct Print and Star CloudPRNT. | Both. It can emit text commands or an image (`asImage`, with `gamma` and `threshold` settings), and it renders SVG. | Apache-2.0 | 4.0.4, 2026-07-31. Active. |
| **QZ Tray** (`qz-tray` npm client) | Desktop app plus JS client. Sends raw commands or documents to local printers from a web page. | Local WebSocket to the QZ Tray app, then the OS print system, USB, serial or network | Raw bytes (you supply them) or documents (PDF/HTML/image) | The npm client says LGPL-2.1. GitHub reports NOASSERTION. Check the licence before relying on it. | 2.3.0, 2026-09-11. Very active. Pushed 2026-11-30. |
| **Print.js** | Prints a page, PDF, image or JSON from the browser through the system print dialog. Not a receipt tool. | Browser print dialog | Document print, no printer commands | MIT | 1.6.0, 2021-02-17. Stale. |
| **@tillpos/xml-escpos-helper** | XML templates to ESC/POS bytes. | None | Text commands | Apache-2.0 | 0.3.1, 2024-01-29. Stale. |
| **Epson ePOS SDK for JavaScript** (ePOS-Print / ePOS-Device) | Vendor SDK for Epson printers, with a command-building API. | Network (HTTP/WebSocket to the printer). Supported connection types: **UNVERIFIED**. | Text commands, bitmaps and a print-by-canvas option. **UNVERIFIED.** | Proprietary Epson licence. **UNVERIFIED.** | **UNVERIFIED.** The doc URL I tried returned 404. |
| **Star WebPRNT SDK** | Vendor SDK. JS builds StarWebPRNT XML requests to the printer's web service. | HTTP to the printer or a Star bridge. **UNVERIFIED.** | Text commands and canvas bitmaps. **UNVERIFIED.** | Proprietary. **UNVERIFIED.** | **UNVERIFIED.** Both the GitHub and docs URLs returned 404. |
| **recibo** | Named in the brief. I could not find a package (npm returned nothing) or a repo (404). | **UNVERIFIED** | **UNVERIFIED** | **UNVERIFIED** | **UNVERIFIED** |

The following repo names from the brief no longer resolve. All have moved to the `at-point-of-sale` GitHub organisation:
- `NielsLeenheer/EscPosEncoder`
- `NielsLeenheer/WebUSB-ESC-POS-Encoder`
- `point-of-sale/webusb-receipt-printer`

## How tickertape differs

Based only on the README and the three requirements specs I read:

- **Raster only for printing.** `render(page, profile)` draws a laid-out `Page` into a 1-bit Bitmap. A Driver turns that into ESC/POS raster bytes or PNG. The other libraries mostly emit text-mode commands. ReceiptLine and react-thermal-printer's `Image` are the nearest overlaps on the raster side.
- **The preview, the PNG file and the printer share one render function.** It has no DOM dependency and runs in Node. Bitmap fonts (Spleen 12x24 and 8x16) are baked in, so output should be the same on every device.
- **Layout is a separate stage.** A pure function turns a `Receipt_Document` and a `Printer_Profile` into a `Page` in whole dots. Layout includes a length budget that uses per-part `priority` and shorter `variants` to drop or replace content. I saw nothing like this in the others.
- **The document is a versioned, validated JSON contract.** It has a Part registry, a JSON Schema for agents and property-based test generators. Others use a fluent builder, JSX or markup.
- **Drivers come with Decoders.** Bytes can be turned back into a Bitmap so tests compare dot for dot. I found no equivalent in the libraries I checked.
- **Driver, Transport and Device_Profile are separate.** The raster-encoding spec builds Drivers and the profile, and no Transport. The README says only that a web page prints to a thermal printer from the browser. How bytes will reach the device is not stated in the docs I read. The libraries above that do ship a transport (WebUSB, WebSerial, QZ Tray) are therefore not like-for-like on that point.

## Caveats
- Maintenance judgements rest on npm release dates, plus GitHub `pushed_at` for four repos (receiptline, node-thermal-printer, react-thermal-printer, qzind/tray). I did not read issue trackers.
- Transport and rendering details for ReceiptPrinterEncoder, escpos-buffer and node-thermal-printer rest on one-page READMEs or API descriptions. I did not read their code.
- I did not read the tickertape specs in full, only their first ~40 lines. Any feature I describe as absent from tickertape may exist further down.

## Sources
- https://github.com/at-point-of-sale/ReceiptPrinterEncoder (the original NielsLeenheer URL redirects here)
- https://registry.npmjs.org/@point-of-sale/receipt-printer-encoder
- https://registry.npmjs.org/@point-of-sale/webusb-receipt-printer
- https://registry.npmjs.org/@point-of-sale/webserial-receipt-printer
- https://registry.npmjs.org/esc-pos-encoder
- https://github.com/grandchef/escpos-buffer and https://registry.npmjs.org/escpos-buffer
- https://github.com/Klemen1337/node-thermal-printer and https://registry.npmjs.org/node-thermal-printer
- https://github.com/seokju-na/react-thermal-printer and https://registry.npmjs.org/react-thermal-printer
- https://github.com/receiptline/receiptline and https://registry.npmjs.org/receiptline
- https://github.com/qzind/tray, https://registry.npmjs.org/qz-tray and https://api.github.com/repos/qzind/tray
- https://registry.npmjs.org/print-js
- https://registry.npmjs.org/@tillpos/xml-escpos-helper
- Local: `/Users/tony/dev/apps/tickertape/README.md`
- Local: `/Users/tony/dev/apps/tickertape/.kiro/specs/raster-encoding/requirements.md`
- Local: `/Users/tony/dev/apps/tickertape/.kiro/specs/receipt-document/requirements.md`
- Local: `/Users/tony/dev/apps/tickertape/.kiro/specs/receipt-layout/requirements.md`
