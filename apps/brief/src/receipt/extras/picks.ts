import type { DateKey } from "../types.js";
import { dayNumber } from "../date.js";
import { CARDS, type CardRecord } from "./cards.js";
import { RIDDLES, type RiddleRecord } from "./riddles.js";
import { SAYINGS, type SayingRecord } from "./sayings.js";

// The riddle and the card of a date. By day number, so everyone gets the same one on the same day.

const mod = (n: number, m: number): number => ((n % m) + m) % m;

export const riddleFor = (date: DateKey): RiddleRecord => RIDDLES[mod(dayNumber(date), RIDDLES.length)]!;
export const cardFor = (date: DateKey): CardRecord => CARDS[mod(dayNumber(date), CARDS.length)]!;
export const sayingFor = (date: DateKey): SayingRecord => SAYINGS[mod(dayNumber(date), SAYINGS.length)]!;

const wordCount = (text: string): number => (text.toLowerCase().match(/[a-z]+/g) ?? []).length;

/** True when the shortened meaning has fewer words than the full passage. The paper then says "Abridged." */
export const isAbridged = (card: CardRecord): boolean => wordCount(card.shortened) < wordCount(card.fullPassage);
