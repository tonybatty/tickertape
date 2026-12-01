// The ids of the stored stories, by shelf, in `order`. Written from the research table of the dark-tales spec.
// A test compares these lists with the picks, the records and the research files.

export const FIRST_CHOICE: Record<1 | 3 | 5, readonly string[]> = {
  1: [
    "aesop-the-old-man-and-death",
    "aesop-the-dog-and-the-shadow",
    "aesop-the-lark-burying-her-father",
    "aesop-the-bull-the-lioness-and-the-wild-boar-hunter",
    "aesop-the-wasp-and-the-snake",
    "aesop-the-boys-and-the-frogs",
    "aesop-the-wolf-in-sheeps-clothing",
    "aesop-the-ass-in-the-lions-skin",
    "aesop-the-lamp",
    "aesop-the-shepherds-boy-and-the-wolf",
  ],
  3: [
    "bierce-present-at-a-hanging",
    "bierce-a-cold-greeting",
    "hearn-jiu-roku-zakura",
    "hearn-oshidori",
    "hearn-mujina",
    "grimm-mr-korbes",
    "andersen-the-dumb-book",
    "chekhov-joy",
    "grimm-the-straw-the-coal-and-the-bean",
    "aesop-the-town-mouse-and-the-country-mouse",
  ],
  5: [
    "poe-shadow-a-parable",
    "bierce-a-fruitless-assignment",
    "bierce-the-other-lodgers",
    "hearn-a-dead-secret",
    "bierce-a-wireless-message",
    "bierce-three-and-one-are-one",
    "chekhov-the-death-of-a-government-clerk",
    "saki-the-open-window",
    "andersen-a-leaf-from-the-sky",
    "grimm-the-wolf-and-the-seven-little-goats",
  ],
};

export const RESERVE: Record<1 | 3 | 5, readonly string[]> = {
  1: [
    "aesop-the-old-lion",
    "aesop-the-sick-kite",
    "aesop-the-laborer-and-the-snake",
  ],
  3: [
    "grimm-the-death-of-the-hen",
    "hearn-ubazakura",
    "bierce-one-summer-night",
    "bierce-an-unfinished-race",
    "grimm-the-mouse-the-bird-and-the-sausage",
    "andersen-in-a-thousand-years",
  ],
  5: [
    "bierce-at-old-man-eckerts",
    "bierce-a-vine-on-a-house",
    "hearn-the-story-of-o-tei",
    "grimm-mother-hulda",
    "grimm-the-elves",
  ],
};
