import type { Story } from "@tickertape/story-library";

/** A story with its word count, worked out at build time by the Vite plugin (Requirement 1.8). */
export type ShownStory = Story & { words: number };
