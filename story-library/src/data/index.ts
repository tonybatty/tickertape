import type { StoryRecord } from "../types.js";
import { RECORD as aesopTheOldManAndDeath } from "./stories/aesop-the-old-man-and-death.js";
import { RECORD as aesopTheDogAndTheShadow } from "./stories/aesop-the-dog-and-the-shadow.js";
import { RECORD as aesopTheLarkBuryingHerFather } from "./stories/aesop-the-lark-burying-her-father.js";
import { RECORD as aesopTheBullTheLionessAndTheWildBoarHunter } from "./stories/aesop-the-bull-the-lioness-and-the-wild-boar-hunter.js";
import { RECORD as aesopTheWaspAndTheSnake } from "./stories/aesop-the-wasp-and-the-snake.js";
import { RECORD as aesopTheBoysAndTheFrogs } from "./stories/aesop-the-boys-and-the-frogs.js";
import { RECORD as aesopTheWolfInSheepsClothing } from "./stories/aesop-the-wolf-in-sheeps-clothing.js";
import { RECORD as aesopTheAssInTheLionsSkin } from "./stories/aesop-the-ass-in-the-lions-skin.js";
import { RECORD as aesopTheLamp } from "./stories/aesop-the-lamp.js";
import { RECORD as aesopTheShepherdsBoyAndTheWolf } from "./stories/aesop-the-shepherds-boy-and-the-wolf.js";
import { RECORD as aesopTheOldLion } from "./stories/aesop-the-old-lion.js";
import { RECORD as aesopTheSickKite } from "./stories/aesop-the-sick-kite.js";
import { RECORD as aesopTheLaborerAndTheSnake } from "./stories/aesop-the-laborer-and-the-snake.js";
import { RECORD as biercePresentAtAHanging } from "./stories/bierce-present-at-a-hanging.js";
import { RECORD as bierceAColdGreeting } from "./stories/bierce-a-cold-greeting.js";
import { RECORD as hearnJiuRokuZakura } from "./stories/hearn-jiu-roku-zakura.js";
import { RECORD as hearnOshidori } from "./stories/hearn-oshidori.js";
import { RECORD as hearnMujina } from "./stories/hearn-mujina.js";
import { RECORD as grimmMrKorbes } from "./stories/grimm-mr-korbes.js";
import { RECORD as andersenTheDumbBook } from "./stories/andersen-the-dumb-book.js";
import { RECORD as chekhovJoy } from "./stories/chekhov-joy.js";
import { RECORD as grimmTheStrawTheCoalAndTheBean } from "./stories/grimm-the-straw-the-coal-and-the-bean.js";
import { RECORD as aesopTheTownMouseAndTheCountryMouse } from "./stories/aesop-the-town-mouse-and-the-country-mouse.js";
import { RECORD as grimmTheDeathOfTheHen } from "./stories/grimm-the-death-of-the-hen.js";
import { RECORD as hearnUbazakura } from "./stories/hearn-ubazakura.js";
import { RECORD as bierceOneSummerNight } from "./stories/bierce-one-summer-night.js";
import { RECORD as bierceAnUnfinishedRace } from "./stories/bierce-an-unfinished-race.js";
import { RECORD as grimmTheMouseTheBirdAndTheSausage } from "./stories/grimm-the-mouse-the-bird-and-the-sausage.js";
import { RECORD as andersenInAThousandYears } from "./stories/andersen-in-a-thousand-years.js";
import { RECORD as poeShadowAParable } from "./stories/poe-shadow-a-parable.js";
import { RECORD as bierceAFruitlessAssignment } from "./stories/bierce-a-fruitless-assignment.js";
import { RECORD as bierceTheOtherLodgers } from "./stories/bierce-the-other-lodgers.js";
import { RECORD as hearnADeadSecret } from "./stories/hearn-a-dead-secret.js";
import { RECORD as bierceAWirelessMessage } from "./stories/bierce-a-wireless-message.js";
import { RECORD as bierceThreeAndOneAreOne } from "./stories/bierce-three-and-one-are-one.js";
import { RECORD as chekhovTheDeathOfAGovernmentClerk } from "./stories/chekhov-the-death-of-a-government-clerk.js";
import { RECORD as sakiTheOpenWindow } from "./stories/saki-the-open-window.js";
import { RECORD as andersenALeafFromTheSky } from "./stories/andersen-a-leaf-from-the-sky.js";
import { RECORD as grimmTheWolfAndTheSevenLittleGoats } from "./stories/grimm-the-wolf-and-the-seven-little-goats.js";
import { RECORD as bierceAtOldManEckerts } from "./stories/bierce-at-old-man-eckerts.js";
import { RECORD as bierceAVineOnAHouse } from "./stories/bierce-a-vine-on-a-house.js";
import { RECORD as hearnTheStoryOfOTei } from "./stories/hearn-the-story-of-o-tei.js";
import { RECORD as grimmMotherHulda } from "./stories/grimm-mother-hulda.js";
import { RECORD as grimmTheElves } from "./stories/grimm-the-elves.js";

// Shelf 1, then shelf 3, then shelf 5. Within a shelf, first choice then reserve, each in `order`.
export const STORIES: readonly StoryRecord[] = [
  aesopTheOldManAndDeath,
  aesopTheDogAndTheShadow,
  aesopTheLarkBuryingHerFather,
  aesopTheBullTheLionessAndTheWildBoarHunter,
  aesopTheWaspAndTheSnake,
  aesopTheBoysAndTheFrogs,
  aesopTheWolfInSheepsClothing,
  aesopTheAssInTheLionsSkin,
  aesopTheLamp,
  aesopTheShepherdsBoyAndTheWolf,
  aesopTheOldLion,
  aesopTheSickKite,
  aesopTheLaborerAndTheSnake,
  biercePresentAtAHanging,
  bierceAColdGreeting,
  hearnJiuRokuZakura,
  hearnOshidori,
  hearnMujina,
  grimmMrKorbes,
  andersenTheDumbBook,
  chekhovJoy,
  grimmTheStrawTheCoalAndTheBean,
  aesopTheTownMouseAndTheCountryMouse,
  grimmTheDeathOfTheHen,
  hearnUbazakura,
  bierceOneSummerNight,
  bierceAnUnfinishedRace,
  grimmTheMouseTheBirdAndTheSausage,
  andersenInAThousandYears,
  poeShadowAParable,
  bierceAFruitlessAssignment,
  bierceTheOtherLodgers,
  hearnADeadSecret,
  bierceAWirelessMessage,
  bierceThreeAndOneAreOne,
  chekhovTheDeathOfAGovernmentClerk,
  sakiTheOpenWindow,
  andersenALeafFromTheSky,
  grimmTheWolfAndTheSevenLittleGoats,
  bierceAtOldManEckerts,
  bierceAVineOnAHouse,
  hearnTheStoryOfOTei,
  grimmMotherHulda,
  grimmTheElves,
];
