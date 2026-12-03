import type { Story } from "@tickertape/story-library";

/** One plate as the kit's `image` part takes it: base64 PNG with its size. */
export interface ShownPlate {
  data: string;
  width: number;
  height: number;
  byteSize: number;
}

/** A story's picture: the caption (artist and year) and a plate for each paper. */
export interface ShownPicture {
  caption: string;
  wide: ShownPlate;
  narrow: ShownPlate;
}

/** A story with its word count and, when it has one, its picture. Both are worked out at build time by the Vite plugin (Requirement 1.8). */
export type ShownStory = Story & { words: number; picture?: ShownPicture };
