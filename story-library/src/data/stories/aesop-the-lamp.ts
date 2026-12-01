// Written by `pnpm stories:fetch`. Do not edit by hand. Changing the text makes every review of this story lapse.

import type { StoryRecord } from "../../types.js";

export const RECORD: StoryRecord = {
  id: "aesop-the-lamp",
  title: "The Lamp",
  author: "Aesop",
  translator: "George Fyler Townsend",
  selection: "first",
  order: 9,
  mark: "neither",
  markReason: "A lamp boasts of its light and the wind puts it out. A fable about boasting, with no ghost.",
  text: "A LAMP, soaked with too much oil and flaring brightly, boasted that it gave more light than the sun. Then a sudden puff of wind arose, and the Lamp was immediately extinguished. Its owner lit it again, and said: “Boast no more, but henceforth be content to give thy light in silence. Know that not even the stars need to be relit.”",
  textHash: "8b8b324fae93d8b0466d630a2b5408e64edf3bc316a0f87369352ab9255d27ed",
  unprintable: [],
  source: {
    ebook: 21,
    urlRead: "https://mirror.csclub.uwaterloo.ca/gutenberg/2/21/21-0.txt",
    fileSha256: "444d101edd13595592266993eb532d3e02b3ef27aa0b7821caaee8ca7fef855f",
    start: {
      line: "The Lamp",
      occurrence: 1,
    },
    end: {
      line: "The Camel and the Arab",
      occurrence: 1,
    },
  },
  facts: {
    authors: [
      {
        name: "Aesop",
        died: null,
        ancient: true,
        sourceUrl: "https://en.wikipedia.org/wiki/Aesop",
        verified: true,
        note: "traditional figure of the 6th century BC; no death year is recorded",
      },
    ],
    translatorDied: {
      value: 1900,
      sourceUrl: "https://en.wikipedia.org/wiki/George_Fyler_Townsend",
      verified: true,
    },
    editionYear: {
      value: 1867,
      sourceUrl: "https://archive.org/details/threehundredaeso00weir_0",
      verified: true,
    },
    editionLabel: "Three Hundred Aesop’s Fables, Routledge, 1867",
  },
};
