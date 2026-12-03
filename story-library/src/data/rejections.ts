// Tony's rejections. Written by `pnpm stories:reject <id>`, in this fixed format, sorted by id.
// A rejected story is kept, never deleted. To undo a rejection, remove its object from this list in git.

import type { Rejection } from "../types.js";

export const REJECTIONS: readonly Rejection[] = [
  {
    id: "aesop-the-old-man-and-death",
    reviewer: "Tony Batty",
    date: "2026-12-03",
    reason: "An old word in the first sentence reads as a slur today.",
  },
  {
    id: "aesop-the-wasp-and-the-snake",
    reviewer: "Tony Batty",
    date: "2026-12-03",
    reason: "The fable turns on a self-killing.",
  },
  {
    id: "bierce-a-fruitless-assignment",
    reviewer: "Tony Batty",
    date: "2026-12-03",
    reason: "Gore, and cruel asylum wording.",
  },
  {
    id: "bierce-one-summer-night",
    reviewer: "Tony Batty",
    date: "2026-12-03",
    reason: "An old racial word, twice.",
  },
  {
    id: "bierce-present-at-a-hanging",
    reviewer: "Tony Batty",
    date: "2026-12-03",
    reason: "Turns on a suicide.",
  },
  {
    id: "bierce-three-and-one-are-one",
    reviewer: "Tony Batty",
    date: "2026-12-03",
    reason: "An old racial phrase in the first paragraph.",
  },
  {
    id: "grimm-mother-hulda",
    reviewer: "Tony Batty",
    date: "2026-12-03",
    reason: "A girl jumps down a well in despair.",
  },
  {
    id: "hearn-jiu-roku-zakura",
    reviewer: "Tony Batty",
    date: "2026-12-03",
    reason: "Ends in a suicide told as a happy idea.",
  },
  {
    id: "hearn-oshidori",
    reviewer: "Tony Batty",
    date: "2026-12-03",
    reason: "A graphic self-killing.",
  },
  {
    id: "hearn-ubazakura",
    reviewer: "Tony Batty",
    date: "2026-12-03",
    reason: "A death asked for and shown as noble.",
  },
];
