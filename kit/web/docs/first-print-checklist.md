# First print checklist

Use Chrome or Edge. Have paper in the printer and a pen.

1. Plug the printer in with the USB cable and switch it on. Do not add it as a printer in the computer's settings.
2. In the repo, run `pnpm install --frozen-lockfile` once, then `pnpm check:dev`. Open `http://127.0.0.1:5199/` in Chrome or Edge. If the port is busy, the command stops with an error. Close what holds port 5199 (find it with `lsof -i :5199`) and run it again.
3. Choose Find the printer. Pick the printer in the list. If it is not there, choose Show all USB devices and pick it.
4. Read the report under "What the browser found". Select it, copy it and paste it into your notes. It holds the maker ID, product ID, interfaces and endpoints.
5. Check the report for an interface with class 0x07 (printer) and an endpoint marked out, bulk. If there is none, write that down.
6. Leave the width at 576 dots. Choose Print the ruler.
7. Read the width. Find the last number you can read on the paper. If it is 576 and the box touches both edges, the width is 576.
8. If the numbers stop at 512, or the right side of the box is missing, the printer is 512 dots. Choose 512 dots and print the ruler again. The last number should now be 512 and the box should touch both edges.
9. Set that width in the Paper picker of the demo, as `kit/web/docs/first-real-print.md` says.
10. Choose Test full cut. The slip should come off with no point left. Write down yes or no.
11. Choose Test partial cut. Two slips print. The paper should stay joined at one point after the first slip and at the end. Write down which cuts worked, and which did nothing or cut all the way.
12. On each cut, measure from the bottom line of the box to the cut. Write the distance in mm. If the cut goes through the box, say so.

If the page says the printer is in use:

1. Close other programs and tabs that print to it.
2. On Windows, Windows holds the printer with its own driver, and Chrome then says "Access denied". Swap it for WinUSB once, with the free Zadig tool (source: https://dev.to/azeem_ullah/webusb-says-access-denied-to-your-receipt-printer-on-windows-here-is-who-has-it-5hl2). This stops Windows printing to it until you undo it.
   1. Write down the printer's current driver name in Device Manager first.
   2. Run Zadig. Choose Options, then List All Devices.
   3. Pick the printer from the list. Check the maker ID and product ID match the report.
   4. Set the driver to the right of the arrow to WinUSB. Choose Replace Driver.
   5. Unplug the printer, plug it in again and choose Find the printer.
   6. To undo it, open Device Manager, choose the printer, then Update driver and pick the old driver you wrote down.
3. On Linux, run `sudo rmmod usblp`, then unplug the printer and plug it in again. If Chrome says permission denied, add a udev rule (source: https://developer.chrome.com/docs/capabilities/usb). Put this in `/etc/udev/rules.d/50-printer.rules`, with the maker ID from the report in four hex digits and no 0x:
   `SUBSYSTEM=="usb", ATTR{idVendor}=="xxxx", MODE="0664", GROUP="plugdev"`
   Make sure you are in the `plugdev` group, then unplug the printer and plug it in again.
4. Choose Find the printer again.

Write down for the record:

1. Maker ID and product ID.
2. The interface class, subclass and protocol, and the endpoint numbers.
3. Your computer, and the browser and its version.
4. The width: 576 or 512.
5. Full cut: worked or not. Partial cut: worked or not, and which one (the middle one or the last one).
6. The distance from the box to the cut, in mm.
7. Anything that printed wrong, with a photo.
