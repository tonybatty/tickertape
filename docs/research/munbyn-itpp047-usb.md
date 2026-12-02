<!-- Research note, 2 December 2026. Every fact has a source link. "Unknown" means no source was found. -->

# MUNBYN ITPP047 over USB

The short answer: nobody has published this printer's USB maker ID, product ID, interface layout or print width in a page that could be read. The first real print has to read them off the printer. The printer check page in `kit/web/check/` does that.

How sure each fact is: **sourced** means a page says it. **Inferred** means it follows from a sourced fact but no page says it. **Unknown** means nothing was found.

## Facts

| Question | Answer | Sureness | Source |
| --- | --- | --- | --- |
| USB maker ID and product ID | Unknown. No page lists them. The MUNBYN help pages never print a `VID:PID`. | Unknown | [MUNBYN help centre, ITPP047 section](https://support.munbyn.com/hc/en-us/categories/4601562900243-Receipt-Printer-ITPP047) |
| Does it use an Epson ID | Unknown. It can pretend to be Epson in software. In "EPSON mode" (set with MUNBYN's Windows setup tool) it shows up to Square as "Epson TM-m30". That is the name it reports to software, and no page says whether the USB maker ID changes. | Unknown for the ID. Sourced for the name | [MUNBYN, Square register over USB](https://support.munbyn.com/hc/en-us/articles/4602258443923-How-to-Install-a-Square-Register-Printer-Using-a-USB-Cable) |
| Bluetooth names (models with Bluetooth) | `TM-m30 001` and `Printer001`. This is a Bluetooth name, not a USB ID. Our printer is USB only. | Sourced | [MUNBYN, Bluetooth troubleshooting](https://support.munbyn.com/hc/en-us/articles/11259712634387-ITPP047-How-to-solve-the-problem-of-Bluetooth-connection-fail-or-disconnection) |
| USB class and interface | Unknown. A USB receipt printer normally has one interface of class 0x07 (printer). That is the usual layout, not something found for this model. | Inferred | [Epson-style printers on Linux (usblp)](https://mike42.me/blog/2015-03-getting-a-usb-receipt-printer-working-on-linux) |
| Endpoints | Unknown. | Unknown | none |
| Bulk IN endpoint for status | Unknown. | Unknown | none |
| Paper width | 80 mm paper, 72 mm print width | Sourced | [MUNBYN 047U product page](https://uk.munbyn.com/products/munbyn-047u-thermal-receipt-printer) |
| Resolution | 203 DPI (8 dots per mm) | Sourced | [MUNBYN 047U product page](https://uk.munbyn.com/products/munbyn-047u-thermal-receipt-printer) |
| Print width in dots | 72 mm at 8 dots per mm is 576 dots. That is arithmetic from the two rows above, not a number MUNBYN prints. Other makers' 80 mm printers list 576 dots at 72 mm, and some list 512 dots at 180 DPI for the same 72.2 mm. | Inferred | [Partner RP-330 manual](https://www.manualslib.com/manual/2739545/Partner-Rp-330.html), [equip 351002 manual](https://manuals.plus/equip/351002-80mm-pos-thermal-printer-manual) |
| 58 mm paper | The ITPP047 can print on 58 mm paper. The width is set with MUNBYN's Windows setup tool. | Sourced | [MUNBYN, 58 mm receipts](https://support.munbyn.com/hc/en-us/articles/33757052479635-ITPP047-Can-I-print-58mm-receipts) |
| Speed | 230 mm a second | Sourced | [MUNBYN 047U product page](https://uk.munbyn.com/products/munbyn-047u-thermal-receipt-printer) |
| It speaks ESC/POS | Yes. The page says the printer is based on ESC/POS commands. MUNBYN also publishes a page that lists the printer's hex commands, but that page returned 403 here and was not read. | Sourced (the claim). Unknown (the command list) | [MUNBYN 047U product page](https://uk.munbyn.com/products/munbyn-047u-thermal-receipt-printer), [MUNBYN ESC/POS command page](https://support.munbyn.com/hc/en-us/articles/11503298932243-ITPP047-esc-pos-HEX-command) |
| `GS v 0` raster images | Not confirmed for this model. The command is in Epson's reference, marked obsolete, and the page says only some printer models support it. | Unknown for the printer | [Epson, GS v 0](https://download4.epson.biz/sec_pubs/pos/reference_en/escpos/gs_lv_0.html) |
| What a too-wide raster row does | In Epson's description, data past the end of the line is not printed. MUNBYN does not say. | Sourced for Epson only | [Epson, GS v 0](https://download4.epson.biz/sec_pubs/pos/reference_en/escpos/gs_lv_0.html) |
| Full cut | `GS V 0` (`1D 56 00`) is "cuts the paper, full cut". It is what Epson defines, and the ITPP047 has an auto cutter. That it obeys this exact command is not confirmed. | Sourced for Epson. Unknown for the printer | [Epson, GS V](https://download4.epson.biz/sec_pubs/pos/reference_en/escpos/gs_cv.html), [MUNBYN 047U product page](https://uk.munbyn.com/products/munbyn-047u-thermal-receipt-printer) |
| Partial cut | `GS V 1` (`1D 56 01`) cuts at once and leaves a point uncut. `GS V 66 n` (`1D 56 42 n`) feeds to the cut position first and then cuts partly. Epson says a printer without an auto cutter only feeds paper for function B. Whether the ITPP047 does either partial cut is not confirmed. | Sourced for Epson. Unknown for the printer | [Epson, GS V](https://download4.epson.biz/sec_pubs/pos/reference_en/escpos/gs_cv.html), [Epson, cutting paper example](https://download4.epson.biz/sec_pubs/pos/reference_en/escpos/cutting_paper.html) |
| Setup tool | MUNBYN's setup tool is for Windows only. It turns EPSON mode on and sets the 58 mm width. | Sourced | [MUNBYN, 58 mm receipts](https://support.munbyn.com/hc/en-us/articles/33757052479635-ITPP047-Can-I-print-58mm-receipts) |
| Self-test page | Hold the feed button while switching on to enter firmware mode on the ITPP047. This is the firmware update step, so it is not proof of the self-test page. MUNBYN asks owners to send the self-test page to support. The page that prints the width is not found. | Unknown | [MUNBYN, firmware](https://support.munbyn.com/hc/en-us/articles/9794921137171-How-to-upgrade-the-firmware-of-ITPP047-printer) |

## WebUSB on each system

| System | What is known | Sureness | Source |
| --- | --- | --- | --- |
| Chrome and Edge | WebUSB works in Chrome 61 and later and in Edge 79 and later, on Windows, macOS, Linux, ChromeOS and Android. Firefox and Safari do not support it. | Sourced | [LambdaTest, WebUSB support](https://www.lambdatest.com/web-technologies/webusb-chrome) |
| Secure page and click | `requestDevice()` needs HTTPS (or localhost) and a click or tap. | Sourced | [Chrome for Developers, WebUSB](https://developer.chrome.com/docs/capabilities/usb) |
| Windows | Windows gives a printer's USB interface to its own driver (`usbprint`). Chrome can only open an interface that is bound to WinUSB, so `open()` fails with "Access denied". The usual fix is to swap the driver for WinUSB with Zadig, and then the printer is no longer a Windows printer until the old driver is put back. | Sourced (for other makers' printers) | [dev.to, WebUSB Access denied on Windows](https://dev.to/azeem_ullah/webusb-says-access-denied-to-your-receipt-printer-on-windows-here-is-who-has-it-5hl2), [Stack Overflow, Access Denied on Windows](https://stackoverflow.com/questions/47143148/webusb-access-denied-trying-to-open-printer-on-windows) |
| Linux | The kernel's `usblp` driver can hold a printer. Running `sudo rmmod usblp` frees it. Chrome also needs permission to open the device, which a udev rule gives. | Sourced | [Odoo app notes, usblp](https://apps.odoo.com/apps/modules/16.0/te_pos_usb_printer), [Chrome for Developers, udev rule](https://developer.chrome.com/docs/capabilities/usb) |
| macOS | A library author says most platforms work with WebUSB and that Windows is the main exception. Another project lists Windows, macOS, Linux and Android Chrome as working. No page was found for the ITPP047 on macOS. MUNBYN has a macOS driver; whether the Mac claims the interface once that driver or a print queue exists is not known. | Sourced in general. Unknown for this printer | [WebUSBReceiptPrinter README](https://github.com/at-point-of-sale/WebUSBReceiptPrinter/blob/main/README.md), [resisnap](https://github.com/danihidayatx/resisnap), [MUNBYN, macOS driver](https://support.munbyn.com/hc/en-us/articles/4926150270611-ITPP047-ITPP098P-Driver-Download-and-Installation) |
| Android | Chrome on Android supports WebUSB. One developer's claim of an interface on a tablet failed with "Unable to claim interface" for a thermal printer. MUNBYN says a USB-A to USB-C adapter is needed. | Sourced | [Stack Overflow, Android claim fails](https://stackoverflow.com/posts/57929120/revisions), [MUNBYN 047U product page](https://uk.munbyn.com/products/munbyn-047u-thermal-receipt-printer) |
| Debug page | `about://device-log` in Chrome shows USB events, and gives more detail on a failed claim. | Sourced | [Chrome for Developers, WebUSB](https://developer.chrome.com/docs/capabilities/usb) |
| Is printer class 0x07 blocked | Not found. The WebUSB spec page could not be fetched. The printer class is not in the lists of blocked classes that people quote (HID, mass storage, audio, video, smart card), but that was not read from the spec here. | Unknown | none |

## What `kit/web` already does

Read from the code on this branch.

- `kit/web/src/usb-vendors.ts`: lists known ESC/POS makers. The MUNBYN ITPP047 is not in it, and its comment already says it may report its own ID or an Epson one. This note found nothing to add.
- `kit/web/src/usb-find.ts`: reuses a device the browser already allows. Otherwise asks the chooser once, with a printer-class filter (`classCode: 7`) plus each listed maker. "Show all USB devices" sends an empty filter list. This is the right order for an unknown ID.
- `kit/web/src/usb-transport.ts`: opens the device, selects the first configuration if none is selected, claims the interface of the first printer-class interface that has an OUT endpoint, and sends 4096-byte chunks. A failure to open, select or claim is reported as `in-use`. This fits the Windows and Linux findings above.
- `kit/web/docs/first-real-print.md`: says to read the print width off the self-test page. This note could not confirm what the self-test page prints, so the check page prints its own ruler as well.

## What this note changes

- The ID, class and endpoints stay unknown until the printer is plugged in. The check page shows them and the checklist says to write them down.
- 576 stays the default width. 512 stays a setting.
- The full cut, `GS V 0`, and the partial cuts, `GS V 1` and `GS V 66 0`, are guesses until the cut tests on the check page are seen to work. `MUNBYN_ITPP047` keeps `partialCut` false for real receipts until then.
