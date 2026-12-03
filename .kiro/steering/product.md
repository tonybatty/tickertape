# Tickertape: product

Tickertape is a kit for printing from a web page to thermal receipt printers.

## Apps

Two apps are built on top of the kit:

- **Story dispenser:** prints a short story at the press of a button, sized to 1, 3, or 5 minutes of reading.
- **Morning Paper:** prints a small paper to use every morning: weather, news, your to-dos, a sudoku and a short story. Its Halloween edition, the Daily Haunt, is a switch in the app. It changes the look only. The story of the day is the same with the switch on or off.

## How printing works

An app describes a receipt as a document. It doesn't decide the layout. This week, the app's own page turns the document into a layout, with `layout` from `kit/core`, for the paper the user picked. Later, one station beside the printer will do this for every app. The station is not built this week.

## Trying it without hardware

Everything works on a screen printer, so no hardware is needed.

## Builds

The judge build has the Halloween look, and the Daily Haunt switch on.
