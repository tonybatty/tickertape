import type { Shelf } from "@tickertape/story-library";
import { chooseStory, type Memory, type Outcome } from "./choose.js";
import type { ShownStory } from "./story.js";

/**
 * Print now (print-now spec, Requirements 1.2 to 1.4): the outcome of a shelf tap that nobody made.
 * When the shelf would offer a choice, the first choice offered is taken. An offer with no choices stays an offer.
 */
export function printNowOutcome(o: { stories: readonly ShownStory[]; shelf: Shelf; darkTales: boolean; memory: Memory; random: () => number }): Outcome {
  const first = chooseStory(o);
  if (first.kind !== "offer") return first;
  const choice = first.offer.choices[0];
  return choice === undefined ? first : chooseStory({ ...o, shelf: choice.shelf, darkTales: choice.darkTales });
}
