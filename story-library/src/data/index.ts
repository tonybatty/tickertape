import type { StoryRecord } from "../types.js";
import { RECORD as aesopTheOldManAndDeath } from "./stories/aesop-the-old-man-and-death.js";
import { RECORD as aesopTheWolfInSheepsClothing } from "./stories/aesop-the-wolf-in-sheeps-clothing.js";
import { RECORD as aesopTheAssInTheLionsSkin } from "./stories/aesop-the-ass-in-the-lions-skin.js";
import { RECORD as aesopTheDogAndTheShadow } from "./stories/aesop-the-dog-and-the-shadow.js";
import { RECORD as grimmMrKorbes } from "./stories/grimm-mr-korbes.js";
import { RECORD as grimmTheDeathOfTheHen } from "./stories/grimm-the-death-of-the-hen.js";
import { RECORD as andersenTheDumbBook } from "./stories/andersen-the-dumb-book.js";
import { RECORD as chekhovJoy } from "./stories/chekhov-joy.js";
import { RECORD as poeShadowAParable } from "./stories/poe-shadow-a-parable.js";
import { RECORD as grimmTheWolfAndTheSevenLittleGoats } from "./stories/grimm-the-wolf-and-the-seven-little-goats.js";
import { RECORD as chekhovTheDeathOfAGovernmentClerk } from "./stories/chekhov-the-death-of-a-government-clerk.js";
import { RECORD as andersenALeafFromTheSky } from "./stories/andersen-a-leaf-from-the-sky.js";
import { RECORD as aesopTheLarkBuryingHerFather } from "./stories/aesop-the-lark-burying-her-father.js";
import { RECORD as aesopTheLamp } from "./stories/aesop-the-lamp.js";
import { RECORD as grimmTheMouseTheBirdAndTheSausage } from "./stories/grimm-the-mouse-the-bird-and-the-sausage.js";
import { RECORD as andersenInAThousandYears } from "./stories/andersen-in-a-thousand-years.js";
import { RECORD as grimmTheElves } from "./stories/grimm-the-elves.js";
import { RECORD as grimmMotherHulda } from "./stories/grimm-mother-hulda.js";

// In the order of Requirement 17.
export const STORIES: readonly StoryRecord[] = [
  aesopTheOldManAndDeath,
  aesopTheWolfInSheepsClothing,
  aesopTheAssInTheLionsSkin,
  aesopTheDogAndTheShadow,
  grimmMrKorbes,
  grimmTheDeathOfTheHen,
  andersenTheDumbBook,
  chekhovJoy,
  poeShadowAParable,
  grimmTheWolfAndTheSevenLittleGoats,
  chekhovTheDeathOfAGovernmentClerk,
  andersenALeafFromTheSky,
  aesopTheLarkBuryingHerFather,
  aesopTheLamp,
  grimmTheMouseTheBirdAndTheSausage,
  andersenInAThousandYears,
  grimmTheElves,
  grimmMotherHulda,
];
