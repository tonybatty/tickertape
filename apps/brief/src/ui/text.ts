import { mergeText, type ScreenText } from "@tickertape/web";

// Every string the page shows, as data. Writing style: plain British English, short sentences, no em dashes,
// no exclamation marks, buttons named for what they do, errors as what happened then numbered steps.

export const TEXT = {
  pageTitle: "The Morning Paper",
  hauntPageTitle: "The Daily Haunt",
  intro:
    "A small paper for your day, with the weather, the news, the sun, a sudoku and your to-dos, printed on a receipt printer or on this screen.",
  orderHeading: "Order to the composing room",
  orderIntro: "Compositor: set the paper to these orders, then press Print paper.",
  paperFor: "Today's paper is for {place}.",
  printPaper: "Print paper",
  printerNotFound: "Your printer was not found, so the paper printed on this screen.",
  printingPaper: "Printing",
  placeLabel: "Place",
  useLocation: "Use my location",
  findingLocation: "Finding your location",
  locationFailed: "Your location could not be found, so the paper still uses {place}.",
  locationSteps: [
    "Check that this site may use your location in the browser's settings.",
    "Press Use my location again.",
    "Or choose a city from the Place list.",
  ],
  todosHeading: "To-dos",
  todoLabel: "To-do {n}",
  addTodo: "Add a to-do",
  remove: "Remove",
  removeTodo: "Remove to-do {n}",
  tooManyTodos: "The paper has room for 8 to-dos.",
  tooManySteps: ["Remove a to-do you have done.", "Then press Add a to-do again."],
  noteLabel: "Note",
  cutBetweenStubs: "Cut between stubs",
  lengthLabel: "Paper length",
  lengthOption: "{cm} cm",
  hauntLabel: "Daily Haunt",
  sectionsHeading: "Sections",
  sectionsIntro: "Switch off what you do not want on your paper.",
  sectionNames: {
    weather: "Weather",
    news: "The news",
    onThisDay: "On this day",
    sky: "Sun times and dark hours",
    moon: "The moon",
    tarot: "Card of the day",
    riddle: "Riddle",
    saying: "Saying",
    sudoku: "Sudoku",
    todos: "To-dos",
    storyStub: "QR code",
  },
  fitsHeading: "What fits on the paper",
  fitFull: "Printed in full.",
  fitShortened: "Shortened.",
  fitLeftOut: "Left out.",
  lengthReport: "This paper is {length} cm long. The length you chose is {budget} cm.",
  overBudget: "It is {over} cm over, because the parts that always print need that much paper.",
  buildFailed: "The paper could not be made from these settings, so the last good paper is shown.",
  buildFailedSteps: ["Check the to-dos and the note.", "Choose another place or paper length.", "Then press Print paper again."],
  machineLabel: "The printer",
  waiting: "The press is waiting. Press Print paper, and the paper comes out here.",
  partNames: {
    masthead: "Masthead and date",
    weather: "Weather",
    news: "Headlines",
    onThisDay: "On this day",
    sky: "Sun times",
    moon: "The moon",
    tarot: "Card of the day",
    riddle: "Riddle",
    saying: "Saying of the day",
    sudoku: "Sudoku",
    riddleAnswer: "Riddle answer",
    storyStub: "QR code",
    note: "Note",
    todos: "To-dos",
  },
} as const;

/** The kit's screen text with the app's own Print button words. */
export const KIT_TEXT: ScreenText = mergeText({
  printButton: TEXT.printPaper,
  printButtonBusy: TEXT.printingPaper,
  slipLabel: "Your paper",
});

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}
