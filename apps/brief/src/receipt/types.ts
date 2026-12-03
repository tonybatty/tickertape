import type { Page, ReceiptDocument } from "@tickertape/core";
import type { Story } from "../stories.js";

export type DateKey = string; // "2026-12-01"

export interface Place {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  timeZone: string;
}

export type Region = "Africa" | "Asia" | "Europe" | "North America" | "South America" | "Oceania";

export interface City extends Place {
  region: Region;
}

/** Data with the moment it was fetched. Its age is `nowMs - fetchedAtMs`. */
export interface Dated<T> {
  data: T;
  fetchedAtMs: number;
}

export interface WeatherDay {
  code: number;
  highC: number;
  lowC: number;
  rainPercent: number;
  windKmh: number;
}

export interface NewsDay {
  headlines: readonly string[];
  onThisDay: { year: number; text: string } | null;
}

export type SectionId =
  | "masthead"
  | "weather"
  | "news"
  | "onThisDay"
  | "sky"
  | "moon"
  | "tarot"
  | "sudoku"
  | "story"
  | "riddle"
  | "saying"
  | "storyStub"
  | "note"
  | "todos";

export interface PaperInput {
  date: DateKey;
  place: Place;
  haunt: boolean;
  /** Already normalised, first to-do first. */
  todos: readonly string[];
  note: string;
  /** Null means no data for today. */
  weather: Dated<WeatherDay> | null;
  news: Dated<NewsDay> | null;
  stories: readonly Story[];
  /** The full address of the Story dispenser, or null. */
  storiesAddress: string | null;
  budgetCm: number;
  /** The saved setting, before the profile and kit checks. */
  partialCut: boolean;
  nowMs: number;
  /** Two columns for the story on 80 mm paper. Left out, it is `TWO_COLUMNS_ON` of the kit. A test or a script sets it. */
  twoColumns?: boolean;
}

export interface Fit {
  part: SectionId;
  state: "full" | "shortened" | "left-out";
  reason: string | null;
}

export type PaperResult =
  | { ok: true; document: ReceiptDocument; page: Page; fits: Fit[]; lengthCm: number; overBudget: number | null; text: string; qr: string | null; art: Array<{ y: number; height: number }> }
  | { ok: false; field: string; message: string };

export interface Capabilities {
  bigStub: boolean;
  tearCut: boolean;
  partialCut: boolean;
}

export type Decision = { kind: "removed"; index: number } | { kind: "variant"; index: number; use: number };
