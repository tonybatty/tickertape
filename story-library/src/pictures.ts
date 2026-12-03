// The pictures of the stories: what a picture record holds and the check that a picture may ship.
// Pure: no file, network or clock. The same rule as story texts: the artist died before 1956 and it came out before 1931.

export type PictureTier = "A" | "B" | "C";

/** Another person credited for the picture, such as an engraver. */
export interface AlsoCredited {
  name: string;
  died: number;
}

/** One picture of one story. Lives in `data/pictures.ts`. */
export interface PictureRecord {
  /** The id of the story it belongs to. */
  id: string;
  /** The file that is downloaded. */
  fileUrl: string;
  /** The page that shows where the file comes from. */
  sourceUrl: string;
  artist: string;
  artistDied: number;
  firstPublished: number;
  /** The book, album or print the picture first came out in. */
  publication: string;
  /** Why the picture is in the public domain, in the source's words. */
  publicDomain: string;
  /** A is drawn for this tale in the same book, B for this tale in another book, C is a period picture of the subject. */
  tier: PictureTier;
  alsoCredited?: readonly AlsoCredited[];
}

export type PictureProblem = "missing" | "died-too-late" | "published-too-late";

/** The year before which the artist must have died. The same as for story texts. */
export const ARTIST_DIED_BEFORE = 1956;
/** The year before which the picture must have come out. The same as for story texts. */
export const FIRST_PUBLISHED_BEFORE = 1931;

const isHttps = (url: unknown): boolean => typeof url === "string" && url.startsWith("https://") && url.length > "https://".length;
const isText = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";
const isYear = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value);

/** Every reason a picture may not ship. An empty list means it may. It lists every problem, not only the first. */
export function pictureProblems(record: PictureRecord): PictureProblem[] {
  const out: PictureProblem[] = [];
  const add = (problem: PictureProblem): void => {
    if (!out.includes(problem)) out.push(problem);
  };
  if (!isHttps(record.fileUrl) || !isHttps(record.sourceUrl) || !isText(record.artist) || !isText(record.publication) || !isText(record.publicDomain)) add("missing");
  if (!isYear(record.artistDied) || !isYear(record.firstPublished) || !["A", "B", "C"].includes(record.tier)) add("missing");
  if (isYear(record.artistDied) && record.artistDied >= ARTIST_DIED_BEFORE) add("died-too-late");
  if (isYear(record.firstPublished) && record.firstPublished >= FIRST_PUBLISHED_BEFORE) add("published-too-late");
  for (const other of record.alsoCredited ?? []) {
    if (!isText(other.name) || !isYear(other.died)) add("missing");
    else if (other.died >= ARTIST_DIED_BEFORE) add("died-too-late");
  }
  return out;
}

export interface PictureCheck {
  /** The pictures that may ship. */
  usable: PictureRecord[];
  /** The pictures that may not, each with every reason. Their stories print with no picture. */
  failed: { id: string; problems: PictureProblem[] }[];
  /** Mistakes in the list itself: a story id that does not exist, or two pictures for one story. */
  problems: string[];
}

/** Checks the list of pictures against the ids of the stories. */
export function checkPictures(records: readonly PictureRecord[], storyIds: ReadonlySet<string>): PictureCheck {
  const usable: PictureRecord[] = [];
  const failed: PictureCheck["failed"] = [];
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const record of records) {
    if (!storyIds.has(record.id)) {
      problems.push(`story-library/src/data/pictures.ts: there is a picture for "${record.id}", which is not a story. Fix the id, or remove the picture.`);
      continue;
    }
    if (seen.has(record.id)) {
      problems.push(`story-library/src/data/pictures.ts: "${record.id}" has more than one picture. Keep one.`);
      continue;
    }
    seen.add(record.id);
    const found = pictureProblems(record);
    if (found.length === 0) usable.push(record);
    else failed.push({ id: record.id, problems: found });
  }
  return { usable, failed, problems };
}

/** The line under a plate: the artist's name, a comma and the year first published. */
export const captionOf = (record: PictureRecord): string => `${record.artist}, ${record.firstPublished}`;

/** One plate as the kit's `image` part takes it: base64 PNG with its size. */
export interface PlateImage {
  data: string;
  width: number;
  height: number;
  byteSize: number;
}

/** What a story carries into an app: the caption and the plate for each paper. */
export interface StoryPicture {
  caption: string;
  /** The plate for 80 mm paper (a 576 dot head). */
  wide: PlateImage;
  /** The plate for 58 mm paper. */
  narrow: PlateImage;
}
