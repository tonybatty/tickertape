import type { Pick, Rejection, Review, StoryRecord } from "../types.js";

/** The data a command works on. Commands read it only through `Io.data()`, never by importing the data files. */
export interface CommandData {
  records: readonly StoryRecord[];
  reviews: readonly Review[];
  rejections: readonly Rejection[];
  picks: readonly Pick[];
}

/** Everything a command needs from the outside world. `scripts/io.ts` is the Node version, tests use a fake. */
export interface Io {
  isTTY: boolean;
  ask(question: string): Promise<string>;
  print(line: string): void;
  /** "" when not set. */
  gitUserName(): string;
  /** YYYY-MM-DD, local time. */
  today(): string;
  readFile(path: string): string;
  /** Writes to a temporary file, then renames it over the target. Paths are relative to the repository root. */
  writeFile(path: string, text: string): void;
  /** Lower-case hex SHA-256. */
  sha256(text: string): string;
  /** `bodyFont.characters`. */
  fontCharacters(): ReadonlySet<string>;
  /** A saved Gutenberg file under `.cache/gutenberg/`, or null. */
  readCache(name: string): string | null;
  writeCache(name: string, text: string): void;
  data(): CommandData;
}

export const REVIEWS_PATH = "story-library/src/data/reviews.ts";
export const REJECTIONS_PATH = "story-library/src/data/rejections.ts";
export const STORIES_FOLDER = "story-library/src/data/stories";

export const NO_TERMINAL_MESSAGE =
  "This command records Tony's own reading, so it must be run by Tony in a terminal. Nothing was changed.";

/** Up to three story ids that are closest to what was typed. */
export function nearestIds(typed: string, ids: readonly string[]): string[] {
  const distance = (a: string, b: string): number => {
    let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i += 1) {
      const row = [i];
      for (let j = 1; j <= b.length; j += 1) {
        row.push(Math.min((previous[j] as number) + 1, (row[j - 1] as number) + 1, (previous[j - 1] as number) + (a[i - 1] === b[j - 1] ? 0 : 1)));
      }
      previous = row;
    }
    return previous[b.length] as number;
  };
  return [...ids]
    .map((id) => ({ id, score: id.includes(typed) && typed !== "" ? 0 : distance(typed, id) }))
    .sort((x, y) => x.score - y.score || (x.id < y.id ? -1 : 1))
    .slice(0, 3)
    .map((x) => x.id);
}
