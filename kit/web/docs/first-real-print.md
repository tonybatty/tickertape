# First real print

Use this the first time the MUNBYN ITPP047 prints from the browser. Use Chrome or Edge, on a page served over HTTPS or from localhost.

## Steps

1. Plug the printer in, load paper and switch it on.
2. Print the printer's self-test page. Hold the feed button while you switch it on, or use the menu in the printer's manual.
3. Read the print width on the self-test page. It is 576 dots or 512 dots. If it gives millimetres, 72 mm is 576 dots and 64 mm is 512 dots.
4. Set that width. Use the Paper picker and choose 80 mm paper and the width you read. The choice is saved in the browser under `tickertape:printer:1`, one setting that the site, the Story dispenser and the Morning Paper share.
5. Choose Print receipt. The receipt appears on the screen.
6. Choose Connect a printer. Pick the printer from the list. If it is not there, choose Show all USB devices.
7. Compare the paper with the screen. They should match, line for line.

## If the print is garbage

Check these in order.

1. The width. Wrong width is the most common cause. Try 576, then 512, in the Paper picker.
2. The driver. The profile must use the ESC/POS raster driver and not the PNG one. The MUNBYN profile does, so a different profile name in the saved setting is the thing to look for.
3. The drawer bytes. Some printers do not like the cash drawer command at the start of a job. Try a profile with no drawer bytes.

## The cheapest fallback

Choose Save print file. It gives the exact bytes that would have gone to the printer. Send them another way, for example with a command line tool or another app that prints raw bytes, and see if the printer takes them.

## What the tests prove

The fake-device tests do not prove the MUNBYN ITPP047. They prove the code, not the MUNBYN ITPP047 itself. Nothing here has run against the real printer until you do the steps above.
