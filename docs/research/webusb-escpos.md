<!-- Research note, 2026-12-01. Facts marked unverified were not confirmed from a primary source. -->

# WebUSB and ESC/POS printers (Epson TM-T20IV and TM-m30III)

The Epson technical reference PDFs and the WICG spec page could not be fetched, so print-width dot counts, buffer sizes and most USB product IDs are unverified.

## 1. WebUSB flow in Chrome

| Step | What to do | Status |
|---|---|---|
| Context | HTTPS or localhost only. `requestDevice()` must be called from a user gesture such as a click. A `usb` Permissions Policy can block it, and iframes need `allow="usb"`. | Verified (Chrome docs) |
| Selection | `navigator.usb.requestDevice({filters:[{vendorId:0x04b8}]})`. Filters accept `vendorId`, `productId`, `classCode`, `subclassCode`, `protocolCode` and `serialNumber`. A narrower filter is `{classCode:7}`, but Chrome's docs show only vendor and product examples. | Verified (docs). The class-7 filter is my inference. |
| Session | `device.open()`, then `selectConfiguration(n)`, then `claimInterface(n)`. Data moves only after the claim. | Verified |
| Interface and endpoint | Find the interface with `bInterfaceClass == 7` (printer). Use its bulk OUT endpoint. Do not hardcode the number. Read it from `device.configuration.interfaces[].alternates[].endpoints[]` where `direction === 'out'` and `type === 'bulk'`. | The enumeration approach is standard WebUSB. The Epson interface layout is unverified. |
| Sending | `transferOut(ep, bytes)`. Chrome's docs say some OSes limit pending transfers. Their example uses 16 KB chunks with at most 3 queued. Transfers on one endpoint run in order. | Verified |
| Reading status | Use `transferIn(epIn, len)` after sending `DLE EOT n` or `GS r`. Printer-class devices often have no bulk IN endpoint. The USB printer class defines a control request GET_PORT_STATUS (0x01), but I did not verify that Epson supports it. If it is supported, it would go through `controlTransferIn({requestType:'class', recipient:'interface', request:1, ...}, 1)`. | Partly unverified |
| Persistence | `navigator.usb.getDevices()` returns devices already granted to the origin, with no prompt. Use it on page load, then `open()`. `device.forget()` revokes the grant (Chrome 101+). Devices are matched across replugs by vendor, product and serial number. If the printer has no serial number, Chrome may treat each port as a different device. | Verified (docs). The serial-number detail is from memory, so treat it as unverified. |
| Debugging | `about://device-log` and `about://usb-internals`. | Verified |

Class 7 is not on the WebUSB protected-class list, which I recall as audio, HID, mass storage, smart card, video and wireless. I could not load the WICG spec, so this is unverified.

## 2. OS claim problems

- **Windows:** `open()` fails with "Access denied" because `usbprint.sys` already owns the printer interface. Chrome can only open interfaces bound to WinUSB.
  - The workaround is to replace the driver with WinUSB using Zadig. The printer then stops working as a normal Windows printer.
  - Alternatives are the driver's virtual COM port with Web Serial, or a local helper such as QZ Tray. Sources: the [dev.to write-up](https://dev.to/azeem_ullah/webusb-says-access-denied-to-your-receipt-printer-on-windows-here-is-who-has-it-5hl2), the [WebUSBReceiptPrinter README](https://github.com/at-point-of-sale/WebUSBReceiptPrinter/blob/main/README.md) and [whatwg/usb#184](https://github.com/whatwg/usb/issues/184). The dev.to author did not reproduce the failure on their own machine and based it on two forum threads.
  - Neither source tests an Epson printer. The same mechanism should apply to Epson's own USB driver, which is unverified.
- **macOS:** Both threads report that it works. I found no Epson-specific confirmation.
- **Linux:**
  - The `usblp` kernel module claims the interface, so `claimInterface` fails ("Unable to claim interface"). Fixes are `sudo rmmod usblp`, or a blacklist entry or udev rule that unbinds it.
  - Device-node permissions also matter. Chrome's docs give a udev rule of the form `SUBSYSTEM=="usb", ATTR{idVendor}=="04b8", MODE="0664", GROUP="plugdev"`.
  - Sources: [Stack Overflow 60790994](https://stackoverflow.com/questions/60790994/webusb-unable-to-claim-interface-error) (a 04b8:0202 printer on Linux), the [Odoo module notes](https://apps.odoo.com/apps/modules/17.0/te_pos_usb_printer) and [Chrome docs](https://developer.chrome.com/docs/capabilities/usb).
- **Browsers:** Chrome and Edge only. Firefox and Safari do not support WebUSB.

## 3. TM-T20IV vs TM-m30III

| Item | TM-T20IV | TM-m30III | Status |
|---|---|---|---|
| Connectivity | USB + serial, or USB + serial + Ethernet. No Bluetooth or Wi-Fi. | Built-in Ethernet, USB-A, USB-B and USB-C (tablet port, up to 18 W). Optional dual Wi-Fi + Bluetooth board, or integrated in "Wireless" models. | Verified ([T20IV](https://epson.com/For-Work/Printers/POS/TM-T20IV-Thermal-Receipt-Printer/p/C31CL47002), [m30III](https://epson.com/For-Work/Printers/POS/OmniLink-TM-m30III-POS-Thermal-Receipt-Printer/p/C31CK50021)) |
| USB hub | No | Yes. Hosts 2 USB devices, 4 on the -H model. | Verified |
| USB VID | 0x04b8 | 0x04b8 | Verified (Epson VID) |
| USB PID | Not documented in anything I read. Unverified. Seen in forums for other Epson models: 0x0202 (TM-T70 and generic interface board), 0x0e03, 0x0e15. | Not documented. Unverified. One forum says 0x0202 is Epson's generic USB interface-board ID, which may apply. 0x0e27 and 0x0e28 appear in lsusb listings with no model named. | Unverified. Enumerate with `getDevices()` and filter on VID only. |
| Paper width | 80 mm (58 mm possible with a guide, 42/31 columns) | 80 mm and 58 mm (58 mm paper is 57.5 mm wide) | Verified ([T20IV leaflet](https://distrinode.fr/documents/8715946739045/epson-tm-t20iv-203-x-203-dpi-wired-thermal-pos-printer-880041-leaflet.pdf), [Epson AU](https://www.epson.com.au/products/receipt-printers/mpos-receipt-printers/tm-m30iii)) |
| Resolution | 203 dpi | 203 dpi | Verified |
| Print width in dots | Not confirmed. From memory: 576 dots (72 mm) at 80 mm, about 420 or 512 at 58 mm. | Same, from memory. | Unverified. Check the technical reference guides listed below. |
| Fonts | 12x24 and 9x17. 42 columns (Font A), 56 or 60 (Font B) at 80 mm. | Font A 12x24 with 48 columns (default). | Verified (leaflets). The 42 vs 48 column difference suggests different default print widths, unconfirmed. |
| Speed | 250 mm/s, up to 310 mm/s on some variants | Up to 300 mm/s | Verified |
| Receive buffer | Not verified | The Epson appendix for the sister TM-m50II lists a 4 KB receive buffer, a 12 KB downloaded buffer and 384 KB of NV graphics memory. The m30III appendix was not fetched. | Unverified for both. The m50II figure is not proof for the m30III. |
| Cutter | Auto cutter, partial or full | Auto cutter, partial or full (the m50II appendix says default partial) | Verified at feature level. Defaults unverified. |
| `GS v 0` raster | Listed | Listed | Verified ([Epson command list](https://download4.epson.biz/sec_pubs/pos/reference_en/escpos/tmm30iii.html)) |
| `GS ( L` / `GS 8 L` graphics | Listed, with sub-functions 48, 50 to 52, 64 to 67, 69 and 80 to 83 | Same list | Verified |
| `DLE EOT`, `GS a` (ASB), `GS r` | Listed | Listed. `DLE ENQ`, `DLE DC4` fn 7 and fn 8 also appear. | Verified |
| `FS ( A` | Not listed | Listed | Verified in the fetched command pages |

The command lists are Epson's "supported commands" pages for [TM-T20IV](https://download4.epson.biz/sec_pubs/pos/reference_en/escpos/tmt20iv.html) and [TM-m30III](https://download4.epson.biz/sec_pubs/pos/reference_en/escpos/tmm30iii.html). I checked them by searching for command names. I did not read the per-model parameter ranges.

## 4. WebUSB quirks and notes

- No Epson-specific WebUSB quirk was found in the docs. The TM-m30III wireless and Ethernet paths cannot be reached by WebUSB. Web Serial can't open raw TCP either, so network printers need ePOS-Print or a Server Direct Print service, or a local helper. This is general, not Epson-tested.
- A printer reachable over USB-C from an Android tablet can be used by WebUSB in Chrome for Android. I did not verify this.
- Large raster jobs should be chunked, for example 16 KB per transfer. An overrun of the receive buffer depends on busy handling in firmware, which I did not verify. Sending `GS ( L` or `GS v 0` in bands (a few hundred rows each) is the usual defensive pattern.
- Status over WebUSB is least certain: confirm whether the interface exposes a bulk IN endpoint on each model before relying on `DLE EOT` or ASB.
- Chromium issue 497327715 describes a possible bypass of WebUSB's protected-class control-transfer block. It does not affect printers, because class 7 is not protected.

## Unverified items to confirm

1. Print width in dots (576 at 80 mm, and the 58 mm figures) on both models.
2. USB product IDs for both models (run `lsusb` or `getDevices()` on real hardware).
3. Receive buffer size for both models.
4. Whether either model exposes a bulk IN endpoint or answers GET_PORT_STATUS.
5. Whether Epson's Windows driver blocks WebUSB `open()`. The evidence is for other brands.
6. The class 7 filter behavior and the WICG protected-class list.

## Sources

- [Chrome for Developers: WebUSB](https://developer.chrome.com/docs/capabilities/usb)
- [WICG WebUSB spec](https://wicg.github.io/webusb/) (page loaded empty in my fetch)
- [Epson TM-T20IV supported commands](https://download4.epson.biz/sec_pubs/pos/reference_en/escpos/tmt20iv.html)
- [Epson TM-m30III supported commands](https://download4.epson.biz/sec_pubs/pos/reference_en/escpos/tmm30iii.html)
- [Epson TM-T20IV product page](https://epson.com/For-Work/Printers/POS/TM-T20IV-Thermal-Receipt-Printer/p/C31CL47002)
- [Epson TM-m30III product page](https://epson.com/For-Work/Printers/POS/OmniLink-TM-m30III-POS-Thermal-Receipt-Printer/p/C31CK50021)
- [Epson Australia TM-m30III](https://www.epson.com.au/products/receipt-printers/mpos-receipt-printers/tm-m30iii)
- [TM-T20IV leaflet (distrinode.fr)](https://distrinode.fr/documents/8715946739045/epson-tm-t20iv-203-x-203-dpi-wired-thermal-pos-printer-880041-leaflet.pdf)
- [TM-m30III spec sheet text (etilize)](https://content.etilize.com/Additional-pdf1/1077784712.pdf)
- [Epson TM-m50II/m30III appendix (manualzz)](https://manualzz.com/doc/o/2pefg4/epson-tm-m50ii-series-technical-reference-appendix)
- [Windows "Access denied" write-up](https://dev.to/azeem_ullah/webusb-says-access-denied-to-your-receipt-printer-on-windows-here-is-who-has-it-5hl2)
- [WebUSBReceiptPrinter README](https://github.com/at-point-of-sale/WebUSBReceiptPrinter/blob/main/README.md)
- [whatwg/usb issue 184](https://github.com/whatwg/usb/issues/184)
- [Stack Overflow: claim interface error](https://stackoverflow.com/questions/60790994/webusb-unable-to-claim-interface-error)
- [Stack Overflow: Epson TM-M30 product ID](https://stackoverflow.com/q/60526817) (cited in a search snippet; the page returned 403 when fetched)
- [Odoo WebUSB printer module (usblp note)](https://apps.odoo.com/apps/modules/17.0/te_pos_usb_printer)
- Technical reference guides to read for the open items: [TM-T20IV TRG](https://files.support.epson.com/pdf/pos/bulk/tm-t20iv_trg_en_rev_d.pdf) and [TM-m30III TRG](https://www.adivo.nl/media/product_attachments/t/m/tm-m30iii_trg_en_revi.pdf). I could not fetch either PDF.
