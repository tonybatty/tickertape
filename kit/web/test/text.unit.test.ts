import { describe, expect, test } from "vitest";
import { ERROR_TEXT, SCREEN_TEXT, fillText } from "../src/index.js";

// Requirements 14.4, 15.1, 15.2, 15.3, 15.4, 15.5, 15.6
// The expected strings are written out here, from the "Screen text" and error tables in design.md.

const EXPECTED_SCREEN_TEXT: Record<string, string> = {
  printButton: "Print receipt",
  printButtonBusy: "Printing",
  connectButton: "Connect a printer",
  connectAnyButton: "Show all USB devices",
  connectHint: "Printed on screen. Connect a printer to print it on paper.",
  connectedWord: "Connected",
  printerLine: "Printer: {paper} mm paper, {dots} dots",
  changeButton: "Change",
  recognisedLine: "Recognised: {name}, {paper} mm",
  askPaper: "Which paper is in your printer?",
  widthTestButton: "2 cm width test",
  widthTestHint: "Prints a short strip that marks both edges.",
  connectAfterCancel: "No printer was chosen. If yours is not in the list, show all USB devices.",
  savePngButton: "Save as PNG",
  saveBytesButton: "Save print file",
  tearButton: "Tear off slip",
  statusIdle: "Ready to print.",
  statusDrawing: "Getting your receipt ready.",
  statusPrinting: "Printing, {percent}% sent.",
  statusDone: "Done. Your receipt has printed.",
  statusFailed: "The receipt did not finish printing.",
  statusNoPrinter: "No printer chosen. Your receipt is on the screen.",
  browserNote:
    "Printing to a printer works in Chrome and Edge, on a computer or an Android phone. You can still see and save your receipt here.",
  paperLabel: "Paper size",
  paper58: "58 mm paper",
  paper80: "80 mm paper",
  widthLabel: "Print width",
  width384: "384 dots",
  width512: "512 dots",
  width576: "576 dots",
  widthHint: "The printer's test page shows the right width.",
  receiptNoText: "This receipt has no text.",
  slipLabel: "Your receipt",
  rulerLength: "Length: {cm} cm",
  rulerInk: "Ink: {metres} m",
  notAvailable: "Not available",
};

const EXPECTED_ERRORS: Record<string, { title: string; steps: string[] }> = {
  "in-use": {
    title: "Something else on this computer is using the printer.",
    steps: [
      "Close any other program or browser tab that prints to this printer.",
      "Unplug the printer, wait a few seconds and plug it in again.",
      "Choose Connect a printer, then Print receipt.",
      "If it still fails, choose Save print file and ask the person who looks after the printer.",
    ],
  },
  unplugged: {
    title: "The printer was unplugged before the receipt finished.",
    steps: [
      "Plug the printer back in and check that it is switched on.",
      "Tear off the part that did print.",
      "Choose Connect a printer, then Print receipt to start again from the top.",
    ],
  },
  "write-failed": {
    title: "The printer stopped taking the receipt.",
    steps: [
      "Check that the printer has paper and that its lid is shut.",
      "Switch the printer off and on again.",
      "Choose Print receipt to try again.",
      "If it still fails, choose Save print file.",
    ],
  },
  "wrong-device": {
    title: "That device cannot print receipts.",
    steps: [
      "Choose Connect a printer again.",
      "Pick the receipt printer from the list.",
      "If it is not in the list, choose Show all USB devices.",
    ],
  },
  "draw-failed": {
    title: "The receipt could not be drawn.",
    steps: ["Choose Print receipt to try again.", "If it fails again, reload the page and try once more."],
  },
};

describe("the default screen text", () => {
  test("equals the table in design.md, string for string", () => {
    expect(SCREEN_TEXT).toEqual(EXPECTED_SCREEN_TEXT);
  });

  test("the error text equals the table in design.md, string for string", () => {
    expect(JSON.parse(JSON.stringify(ERROR_TEXT))).toEqual(EXPECTED_ERRORS);
  });

  test("statusPrinting filled with 40 reads as the design says", () => {
    expect(fillText(SCREEN_TEXT.statusPrinting, { percent: 40 })).toBe("Printing, 40% sent.");
  });

  test("the ruler lines fill in their numbers", () => {
    expect(fillText(SCREEN_TEXT.rulerLength, { cm: 12.5 })).toBe("Length: 12.5 cm");
    expect(fillText(SCREEN_TEXT.rulerInk, { metres: "3.2" })).toBe("Ink: 3.2 m");
  });
});
