// The words of the page, as data (site, Requirements 1.2, 2.2, 7.2, 9.2 to 9.5). The first drafts are Tony's to change.
// The tests read these strings for style and for claims, so nothing here is typed anywhere else.

export const SITE_TEXT = {
  sentence: "Tickertape is a kit that prints from a web page to thermal receipt printers.",
  dateEdition: "Daily edition",
  dateFallback: "Printed on the web",
  datePrice: "Free to read",
  leadBody:
    "You write a short document and Tickertape draws it as dots. The dots go to a screen printer on the page, or over USB to a real receipt printer. Two small apps come with it: a story dispenser and a daily paper.",
  storiesName: "Story dispenser",
  storiesLine: "Press a button and a short story comes out as a receipt, sized to read in 1, 3 or 5 minutes. It starts with Dark tales on, so dark tales come first.",
  storiesLink: "Open the Story dispenser",
  paperName: "Morning Paper",
  paperLineTemplate: "A small paper to print each morning, with %LIST%. You can switch off any part. It starts with the Daily Haunt look on.",
  paperLink: "Open the Morning Paper",
  helloCaption: "This is the document that made the receipt.",
  useTitle: "Use the kit from the repository",
  useIntro: "The kit is not available as a package. You use it from a copy of the repository.",
  footerRepo: "Tickertape on GitHub",
  footerLicence: "MIT Licence",
  drawFailed: "The receipt could not be drawn. Reload the page to try again.",
} as const;

export const REPO_URL = "https://github.com/tonybatty/tickertape";

export interface RepoStep {
  text: string;
  kind: "command" | "prose";
}

export const REPO_STEPS: readonly RepoStep[] = [
  { text: `git clone ${REPO_URL}`, kind: "command" },
  { text: "pnpm install", kind: "command" },
  { text: "pnpm browsers", kind: "command" },
  { text: "pnpm test", kind: "command" },
  {
    text: "To build your own page, add a folder to the workspace. In its package.json, depend on @tickertape/core and @tickertape/web with workspace:*.",
    kind: "prose",
  },
];

/** Fixed by Tony in the roadmap (stage 9). Exactly two sentences. */
export const BROWSER_LINE =
  "Both apps work with no printer, on a screen printer. Chrome, Edge and Opera on a computer or an Android phone can print over USB, but Safari and Firefox cannot.";

/** The words the Morning Paper card may claim, in this order, each only when `apps/brief` has the Section. */
export const PAPER_CLAIMS: readonly { id: string; words: string }[] = [
  { id: "weather", words: "the weather" },
  { id: "news", words: "gentle news" },
  { id: "riddle", words: "a riddle" },
  { id: "sudoku", words: "a sudoku" },
  { id: "todos", words: "your to-dos" },
];

export type PaperLine = { ok: true; text: string } | { ok: false; message: string };

/** The card line for the Section ids of the app. It names a thing only when its id is in `ids`. */
export function paperLineFor(ids: readonly string[]): PaperLine {
  const words = PAPER_CLAIMS.filter((claim) => ids.includes(claim.id)).map((claim) => claim.words);
  if (words.length === 0) {
    return { ok: false, message: "The Morning Paper has none of the Sections the card can name, so no card line can be written." };
  }
  const list = words.length === 1 ? words[0]! : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]!}`;
  return { ok: true, text: SITE_TEXT.paperLineTemplate.replace("%LIST%", list) };
}
