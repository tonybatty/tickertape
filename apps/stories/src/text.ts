import { fillText, mergeText } from "@tickertape/web";

// Every string the page shows, as data. Writing style: plain British English, short sentences, no em dashes,
// no exclamation marks, buttons named for what they do, errors as what happened then numbered steps.

export const SCREEN_TEXT = {
  pageTitle: "Story dispenser",
  emptyHint: "Pick how long you have. A story comes out of the slot.",
  shelfButton: "Print a {minutes} minute story",
  darkLabel: "Dark tales",
  darkOn: "On: dark tales first.",
  darkOff: "Off: any story can come out.",
  offerNoDark: "There is no dark tale that short.",
  offerEmptyShelf: "This shelf has no stories in this build.",
  offerEmptyBuild: "This build has no stories yet.",
  choiceDark: "Print a dark tale from the {minutes} minute shelf",
  choiceAny: "Print any {minutes} minute story",
  settingsTitle: "Printer settings",
  backHome: "Back to Tickertape",
  printerNotFound: "Your printer was not found, so the story printed on this screen.",
  failureTitle: "The story could not be laid out.",
  failureSteps: ["Tap the button again.", "If it fails again, tap a different shelf."] as readonly string[],
  awaitingReview: "Awaiting review. This story is not in the published build.",
  slotLabel: "Printer slot",
};

export type AppText = typeof SCREEN_TEXT;

/** Changes to the status lines of the kit's PrinterStatus Control. */
export const OVERRIDES = {
  statusIdle: "Pick a shelf to print a story.",
  statusDone: "Your story is ready to read.",
};

/** The kit's own text with the two status lines changed. */
export const KIT_TEXT = mergeText(OVERRIDES);

export const shelfLabel = (minutes: number): string => fillText(SCREEN_TEXT.shelfButton, { minutes });
export const choiceDarkLabel = (minutes: number): string => fillText(SCREEN_TEXT.choiceDark, { minutes });
export const choiceAnyLabel = (minutes: number): string => fillText(SCREEN_TEXT.choiceAny, { minutes });
