// Data only. Every riddle and card meaning is copied from a public domain book. None is written by the project.
// Quoted text is word for word. Tony reads this before it ships. Reading copy: docs/riddles-and-cards.md.
// Typographic copy rules: a hyphen at a line end is joined, the space before a question mark is closed, verse keeps its line breaks as \n.

export interface RiddleRecord {
  id: string;
  /** The riddle, word for word. Verse lines are joined with \n. */
  text: string;
  /** The answer as the book gives it. */
  answer: string;
  book: string;
  year: number;
  edition: string;
  /** Printed page number of the riddle. */
  page: number;
  pageKind: string;
  /** Printed page of the answer, or a note when the page has no number. */
  answerPage: string;
  link: string;
  answerLink: string;
  /** Scan leaf (1-based) of the riddle in the Internet Archive item. */
  scanLeaf: number;
  /** What the text was checked against: the page image, or the OCR text of the scan. */
  textCheck: "page image" | "OCR text";
  /** Set only when OCR damage was fixed. */
  ocrFix?: string;
}

export const RIDDLES: readonly RiddleRecord[] = [
  {
    "id": "riddle-01",
    "text": "I'm rough and smooth, I'm wet and dry;\nMy station low, my title high;\nThe king my lawful master is,\nI'm used by all, yet only his.",
    "answer": "High road.",
    "book": "Charades, Enigmas, and Riddles, collected by a Cantab",
    "year": 1862,
    "edition": "Fourth edition. London: Bell and Daldy, Fleet Street, 1862 (from the title page). Internet Archive scan charadesenigmasr00cant.",
    "page": 42,
    "pageKind": "printed page number, read from the page image of the 1862 printing (the cited copy)",
    "answerPage": "59 (number not printed on that page)",
    "link": "https://archive.org/details/charadesenigmasr00cant/page/n59",
    "answerLink": "https://archive.org/details/charadesenigmasr00cant/page/n76",
    "scanLeaf": 60,
    "textCheck": "page image",
    "ocrFix": "OCR read \"Pm\" for \"I'm\"; page image 42 shows \"I'm\"."
  },
  {
    "id": "riddle-02",
    "text": "I fill the mouth, but not with meat,\nFor they that chew me cannot eat;\nAnd they that use my aid to win,\nAre like me most when taken in.",
    "answer": "Bit.",
    "book": "Charades, Enigmas, and Riddles, collected by a Cantab",
    "year": 1862,
    "edition": "Fourth edition. London: Bell and Daldy, Fleet Street, 1862 (from the title page). Internet Archive scan charadesenigmasr00cant. Pages 43, 45, 46 and 49 are the same in the 1869 printing (archive.org charadesenigmas00chargoog).",
    "page": 43,
    "pageKind": "printed page number, read from the page image of the 1862 printing (the cited copy)",
    "answerPage": "59 (number not printed on that page)",
    "link": "https://archive.org/details/charadesenigmasr00cant/page/n60",
    "answerLink": "https://archive.org/details/charadesenigmasr00cant/page/n76",
    "scanLeaf": 61,
    "textCheck": "page image"
  },
  {
    "id": "riddle-03",
    "text": "It's a wonder you ask for—yet who would suppose\nThat the more you take from it the larger it grows?",
    "answer": "A hole.",
    "book": "Charades, Enigmas, and Riddles, collected by a Cantab",
    "year": 1862,
    "edition": "Fourth edition. London: Bell and Daldy, Fleet Street, 1862 (from the title page). Internet Archive scan charadesenigmasr00cant. Pages 43, 45, 46 and 49 are the same in the 1869 printing (archive.org charadesenigmas00chargoog).",
    "page": 45,
    "pageKind": "printed page number, read from the page image of the 1862 printing (the cited copy)",
    "answerPage": "59 (number not printed on that page)",
    "link": "https://archive.org/details/charadesenigmasr00cant/page/n62",
    "answerLink": "https://archive.org/details/charadesenigmasr00cant/page/n76",
    "scanLeaf": 63,
    "textCheck": "page image"
  },
  {
    "id": "riddle-04",
    "text": "Cut down, yet saved with much ado and pain;\nScattered, dispersed, yet gathered up again;\nWithered tho' young, tho' dying, yet perfumed,\nLaid up with care, but kept to be consumed.",
    "answer": "Hay.",
    "book": "Charades, Enigmas, and Riddles, collected by a Cantab",
    "year": 1862,
    "edition": "Fourth edition. London: Bell and Daldy, Fleet Street, 1862 (from the title page). Internet Archive scan charadesenigmasr00cant. Pages 43, 45, 46 and 49 are the same in the 1869 printing (archive.org charadesenigmas00chargoog).",
    "page": 45,
    "pageKind": "printed page number, read from the page image of the 1862 printing (the cited copy)",
    "answerPage": "59 (number not printed on that page)",
    "link": "https://archive.org/details/charadesenigmasr00cant/page/n62",
    "answerLink": "https://archive.org/details/charadesenigmasr00cant/page/n76",
    "scanLeaf": 63,
    "textCheck": "page image"
  },
  {
    "id": "riddle-05",
    "text": "Enough for one, too much for two, and nothing at all for three.",
    "answer": "A secret.",
    "book": "Charades, Enigmas, and Riddles, collected by a Cantab",
    "year": 1862,
    "edition": "Fourth edition. London: Bell and Daldy, Fleet Street, 1862 (from the title page). Internet Archive scan charadesenigmasr00cant. Pages 43, 45, 46 and 49 are the same in the 1869 printing (archive.org charadesenigmas00chargoog).",
    "page": 46,
    "pageKind": "printed page number, read from the page image of the 1862 printing (the cited copy)",
    "answerPage": "59 (number not printed on that page)",
    "link": "https://archive.org/details/charadesenigmasr00cant/page/n63",
    "answerLink": "https://archive.org/details/charadesenigmasr00cant/page/n76",
    "scanLeaf": 64,
    "textCheck": "page image"
  },
  {
    "id": "riddle-06",
    "text": "Formed long ago, yet made to-day,\nAnd most employed while others sleep;\nWhat few would like to give away,\nAnd fewer still would wish to keep.",
    "answer": "Bed.",
    "book": "Charades, Enigmas, and Riddles, collected by a Cantab",
    "year": 1862,
    "edition": "Fourth edition. London: Bell and Daldy, Fleet Street, 1862 (from the title page). Internet Archive scan charadesenigmasr00cant. Pages 43, 45, 46 and 49 are the same in the 1869 printing (archive.org charadesenigmas00chargoog).",
    "page": 49,
    "pageKind": "printed page number, read from the page image of the 1862 printing (the cited copy)",
    "answerPage": "59 (number not printed on that page)",
    "link": "https://archive.org/details/charadesenigmasr00cant/page/n66",
    "answerLink": "https://archive.org/details/charadesenigmasr00cant/page/n76",
    "scanLeaf": 67,
    "textCheck": "page image"
  },
  {
    "id": "riddle-07",
    "text": "What is that which nobody likes to have or to lose?",
    "answer": "A lawsuit.",
    "book": "Charades, Enigmas, and Riddles, collected by a Cantab",
    "year": 1862,
    "edition": "Fourth edition. London: Bell and Daldy, Fleet Street, 1862 (from the title page). Internet Archive scan charadesenigmasr00cant.",
    "page": 66,
    "pageKind": "printed page number, read from the page image of the 1862 printing (the cited copy)",
    "answerPage": "106",
    "link": "https://archive.org/details/charadesenigmasr00cant/page/n83",
    "answerLink": "https://archive.org/details/charadesenigmasr00cant/page/n123",
    "scanLeaf": 84,
    "textCheck": "OCR text"
  },
  {
    "id": "riddle-08",
    "text": "Who is that lady whose visits nobody likes, though her mother is welcomed by all parties?",
    "answer": "Miss Fortune.",
    "book": "Charades, Enigmas, and Riddles, collected by a Cantab",
    "year": 1862,
    "edition": "Fourth edition. London: Bell and Daldy, Fleet Street, 1862 (from the title page). Internet Archive scan charadesenigmasr00cant.",
    "page": 67,
    "pageKind": "printed page number, read from the page image of the 1862 printing (the cited copy)",
    "answerPage": "106",
    "link": "https://archive.org/details/charadesenigmasr00cant/page/n84",
    "answerLink": "https://archive.org/details/charadesenigmasr00cant/page/n123",
    "scanLeaf": 85,
    "textCheck": "page image"
  },
  {
    "id": "riddle-09",
    "text": "Name me and you destroy me.",
    "answer": "Silence.",
    "book": "Charades, Enigmas, and Riddles, collected by a Cantab",
    "year": 1862,
    "edition": "Fourth edition. London: Bell and Daldy, Fleet Street, 1862 (from the title page). Internet Archive scan charadesenigmasr00cant.",
    "page": 67,
    "pageKind": "printed page number, read from the page image of the 1862 printing (the cited copy)",
    "answerPage": "107",
    "link": "https://archive.org/details/charadesenigmasr00cant/page/n84",
    "answerLink": "https://archive.org/details/charadesenigmasr00cant/page/n124",
    "scanLeaf": 85,
    "textCheck": "page image"
  },
  {
    "id": "riddle-10",
    "text": "Where is happiness always to be found?",
    "answer": "In the dictionary.",
    "book": "Charades, Enigmas, and Riddles, collected by a Cantab",
    "year": 1862,
    "edition": "Fourth edition. London: Bell and Daldy, Fleet Street, 1862 (from the title page). Internet Archive scan charadesenigmasr00cant.",
    "page": 68,
    "pageKind": "printed page number, read from the page image of the 1862 printing (the cited copy)",
    "answerPage": "107",
    "link": "https://archive.org/details/charadesenigmasr00cant/page/n85",
    "answerLink": "https://archive.org/details/charadesenigmasr00cant/page/n124",
    "scanLeaf": 86,
    "textCheck": "OCR text"
  },
  {
    "id": "riddle-11",
    "text": "You eat me, you drink me; describe me, who can:\nI'm sometimes a woman, and sometimes a man.",
    "answer": "A toast.",
    "book": "Charades, Enigmas, and Riddles, collected by a Cantab",
    "year": 1862,
    "edition": "Fourth edition. London: Bell and Daldy, Fleet Street, 1862 (from the title page). Internet Archive scan charadesenigmasr00cant.",
    "page": 54,
    "pageKind": "printed page number, read from the page image of the 1862 printing (the cited copy)",
    "answerPage": "60",
    "link": "https://archive.org/details/charadesenigmasr00cant/page/n71",
    "answerLink": "https://archive.org/details/charadesenigmasr00cant/page/n77",
    "scanLeaf": 72,
    "textCheck": "page image"
  },
  {
    "id": "riddle-12",
    "text": "Which is best, — a little fat pig, or a fat little pig?",
    "answer": "A fat little pig.",
    "book": "Charades, Enigmas, and Riddles, collected by a Cantab",
    "year": 1862,
    "edition": "Fourth edition. London: Bell and Daldy, Fleet Street, 1862 (from the title page). Internet Archive scan charadesenigmasr00cant.",
    "page": 69,
    "pageKind": "printed page number, read from the page image of the 1862 printing (the cited copy)",
    "answerPage": "108",
    "link": "https://archive.org/details/charadesenigmasr00cant/page/n86",
    "answerLink": "https://archive.org/details/charadesenigmasr00cant/page/n125",
    "scanLeaf": 87,
    "textCheck": "OCR text"
  },
  {
    "id": "riddle-13",
    "text": "Why does a cat look on first one side and then another when she enters a room?",
    "answer": "Because she can't look on both sides at the same time.",
    "book": "Conundrums, Riddles and Puzzles",
    "year": 1903,
    "edition": "Dean Rivers. Philadelphia: The Penn Publishing Company, 1903. Internet Archive scan conundrumsriddle00rive.",
    "page": 14,
    "pageKind": "printed page number (read from the page image or the OCR header)",
    "answerPage": "14",
    "link": "https://archive.org/details/conundrumsriddle00rive/page/n17",
    "answerLink": "https://archive.org/details/conundrumsriddle00rive/page/n17",
    "scanLeaf": 18,
    "textCheck": "OCR text"
  },
  {
    "id": "riddle-14",
    "text": "What is the first thing a man sets in his garden?",
    "answer": "His foot.",
    "book": "Conundrums, Riddles and Puzzles",
    "year": 1903,
    "edition": "Dean Rivers. Philadelphia: The Penn Publishing Company, 1903. Internet Archive scan conundrumsriddle00rive.",
    "page": 15,
    "pageKind": "printed page number (read from the page image or the OCR header)",
    "answerPage": "15",
    "link": "https://archive.org/details/conundrumsriddle00rive/page/n18",
    "answerLink": "https://archive.org/details/conundrumsriddle00rive/page/n18",
    "scanLeaf": 19,
    "textCheck": "OCR text"
  },
  {
    "id": "riddle-15",
    "text": "Who were the first astronomers?",
    "answer": "The stars, because they have studded the heavens ever since the creation.",
    "book": "Conundrums, Riddles and Puzzles",
    "year": 1903,
    "edition": "Dean Rivers. Philadelphia: The Penn Publishing Company, 1903. Internet Archive scan conundrumsriddle00rive.",
    "page": 15,
    "pageKind": "printed page number (read from the page image or the OCR header)",
    "answerPage": "15",
    "link": "https://archive.org/details/conundrumsriddle00rive/page/n18",
    "answerLink": "https://archive.org/details/conundrumsriddle00rive/page/n18",
    "scanLeaf": 19,
    "textCheck": "OCR text"
  },
  {
    "id": "riddle-16",
    "text": "What is the longest word in the English language?",
    "answer": "Smiles, because there is a mile between the first and last letter.",
    "book": "Conundrums, Riddles and Puzzles",
    "year": 1903,
    "edition": "Dean Rivers. Philadelphia: The Penn Publishing Company, 1903. Internet Archive scan conundrumsriddle00rive.",
    "page": 27,
    "pageKind": "printed page number (read from the page image or the OCR header)",
    "answerPage": "27",
    "link": "https://archive.org/details/conundrumsriddle00rive/page/n30",
    "answerLink": "https://archive.org/details/conundrumsriddle00rive/page/n30",
    "scanLeaf": 31,
    "textCheck": "page image"
  },
  {
    "id": "riddle-17",
    "text": "Why is a stick of candy like a race-horse?",
    "answer": "Because the more you lick it the faster it goes.",
    "book": "Conundrums, Riddles and Puzzles",
    "year": 1903,
    "edition": "Dean Rivers. Philadelphia: The Penn Publishing Company, 1903. Internet Archive scan conundrumsriddle00rive.",
    "page": 27,
    "pageKind": "printed page number (read from the page image or the OCR header)",
    "answerPage": "27",
    "link": "https://archive.org/details/conundrumsriddle00rive/page/n30",
    "answerLink": "https://archive.org/details/conundrumsriddle00rive/page/n30",
    "scanLeaf": 31,
    "textCheck": "page image",
    "ocrFix": "OCR read \"Wh}^\" for \"Why\"; page image 27 shows \"Why\"."
  },
  {
    "id": "riddle-18",
    "text": "What is that which you can keep after giving to some one else?",
    "answer": "Your word.",
    "book": "Conundrums, Riddles and Puzzles",
    "year": 1903,
    "edition": "Dean Rivers. Philadelphia: The Penn Publishing Company, 1903. Internet Archive scan conundrumsriddle00rive.",
    "page": 28,
    "pageKind": "printed page number (read from the page image or the OCR header)",
    "answerPage": "28",
    "link": "https://archive.org/details/conundrumsriddle00rive/page/n31",
    "answerLink": "https://archive.org/details/conundrumsriddle00rive/page/n31",
    "scanLeaf": 32,
    "textCheck": "OCR text"
  },
  {
    "id": "riddle-19",
    "text": "What is the largest room in the world?",
    "answer": "The room for improvement.",
    "book": "Conundrums, Riddles and Puzzles",
    "year": 1903,
    "edition": "Dean Rivers. Philadelphia: The Penn Publishing Company, 1903. Internet Archive scan conundrumsriddle00rive.",
    "page": 29,
    "pageKind": "printed page number (read from the page image or the OCR header)",
    "answerPage": "29",
    "link": "https://archive.org/details/conundrumsriddle00rive/page/n32",
    "answerLink": "https://archive.org/details/conundrumsriddle00rive/page/n32",
    "scanLeaf": 33,
    "textCheck": "page image",
    "ocrFix": "OCR read \"Tlie\"; page image 29 shows \"The\"."
  },
  {
    "id": "riddle-20",
    "text": "What are they which, though always drunk, are never intoxicated?",
    "answer": "Toasts.",
    "book": "Conundrums, Riddles and Puzzles",
    "year": 1903,
    "edition": "Dean Rivers. Philadelphia: The Penn Publishing Company, 1903. Internet Archive scan conundrumsriddle00rive.",
    "page": 30,
    "pageKind": "printed page number (read from the page image or the OCR header)",
    "answerPage": "30",
    "link": "https://archive.org/details/conundrumsriddle00rive/page/n33",
    "answerLink": "https://archive.org/details/conundrumsriddle00rive/page/n33",
    "scanLeaf": 34,
    "textCheck": "OCR text"
  },
  {
    "id": "riddle-21",
    "text": "Why is a crow the bravest bird in the world?",
    "answer": "Because it never shows the white feather.",
    "book": "Conundrums, Riddles and Puzzles",
    "year": 1903,
    "edition": "Dean Rivers. Philadelphia: The Penn Publishing Company, 1903. Internet Archive scan conundrumsriddle00rive.",
    "page": 30,
    "pageKind": "printed page number (read from the page image or the OCR header)",
    "answerPage": "30",
    "link": "https://archive.org/details/conundrumsriddle00rive/page/n33",
    "answerLink": "https://archive.org/details/conundrumsriddle00rive/page/n33",
    "scanLeaf": 34,
    "textCheck": "OCR text"
  },
  {
    "id": "riddle-22",
    "text": "What is that which we often return, but never borrow?",
    "answer": "Thanks.",
    "book": "Conundrums, Riddles and Puzzles",
    "year": 1903,
    "edition": "Dean Rivers. Philadelphia: The Penn Publishing Company, 1903. Internet Archive scan conundrumsriddle00rive.",
    "page": 33,
    "pageKind": "printed page number (read from the page image or the OCR header)",
    "answerPage": "33",
    "link": "https://archive.org/details/conundrumsriddle00rive/page/n36",
    "answerLink": "https://archive.org/details/conundrumsriddle00rive/page/n36",
    "scanLeaf": 37,
    "textCheck": "OCR text"
  },
  {
    "id": "riddle-23",
    "text": "What table has no legs to stand upon?",
    "answer": "The multiplication table.",
    "book": "Conundrums, Riddles and Puzzles",
    "year": 1903,
    "edition": "Dean Rivers. Philadelphia: The Penn Publishing Company, 1903. Internet Archive scan conundrumsriddle00rive.",
    "page": 33,
    "pageKind": "printed page number (read from the page image or the OCR header)",
    "answerPage": "33",
    "link": "https://archive.org/details/conundrumsriddle00rive/page/n36",
    "answerLink": "https://archive.org/details/conundrumsriddle00rive/page/n36",
    "scanLeaf": 37,
    "textCheck": "OCR text"
  },
  {
    "id": "riddle-24",
    "text": "Why is a dog biting his tail like a good manager?",
    "answer": "Because he makes both ends meet.",
    "book": "Conundrums, Riddles and Puzzles",
    "year": 1903,
    "edition": "Dean Rivers. Philadelphia: The Penn Publishing Company, 1903. Internet Archive scan conundrumsriddle00rive.",
    "page": 34,
    "pageKind": "printed page number (read from the page image or the OCR header)",
    "answerPage": "34",
    "link": "https://archive.org/details/conundrumsriddle00rive/page/n37",
    "answerLink": "https://archive.org/details/conundrumsriddle00rive/page/n37",
    "scanLeaf": 38,
    "textCheck": "OCR text"
  },
  {
    "id": "riddle-25",
    "text": "Why is a watch-dog larger by night than by day?",
    "answer": "Because at night he is let out, and in the day he is taken in.",
    "book": "Conundrums, Riddles and Puzzles",
    "year": 1903,
    "edition": "Dean Rivers. Philadelphia: The Penn Publishing Company, 1903. Internet Archive scan conundrumsriddle00rive.",
    "page": 34,
    "pageKind": "printed page number (read from the page image or the OCR header)",
    "answerPage": "34",
    "link": "https://archive.org/details/conundrumsriddle00rive/page/n37",
    "answerLink": "https://archive.org/details/conundrumsriddle00rive/page/n37",
    "scanLeaf": 38,
    "textCheck": "OCR text"
  }
];
