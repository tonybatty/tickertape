import { CURRENT_VERSION } from "@tickertape/core";
import { helloDocument } from "./hello-document";

export interface Example {
  id: string;
  name: string;
  /** The text that goes in the box: JSON, two spaces to a level. */
  text: string;
}

const plain = (text: string, bold = false) => [{ text, bold }];

const todo = {
  version: CURRENT_VERSION,
  parts: [
    { name: "masthead", title: "To do", tagline: "Saturday" },
    {
      name: "tickList",
      items: [
        { text: "Water the plants", done: true },
        { text: "Post the parcel", done: true },
        { text: "Buy bread and milk", done: false },
        { text: "Call Sam", done: false },
      ],
    },
    { name: "ornament", length: "full" },
    { name: "cut" },
  ],
};

const stub = {
  version: CURRENT_VERSION,
  parts: [
    { name: "stub", title: "The lighthouse keeper", code: "STORY 0007", note: "A 3 minute read" },
    { name: "cut" },
  ],
};

const table = {
  version: CURRENT_VERSION,
  parts: [
    { name: "sectionBar", title: "Cafe bill" },
    {
      name: "table",
      columns: [{ minWidth: 12 }, { minWidth: 5 }],
      headerRows: [[plain("Item", true), plain("Price", true)]],
      rows: [
        [plain("Tea"), plain("2.40")],
        [plain("Toast"), plain("3.10")],
        [plain("Jam"), plain("0.50")],
      ],
      footerRows: [[plain("Total", true), plain("6.00", true)]],
    },
    { name: "cut" },
  ],
};

const asText = (document: unknown): string => JSON.stringify(document, null, 2);

/** The first Example is the hello receipt, which is also what the page starts with. */
export const EXAMPLES: readonly Example[] = [
  { id: "hello", name: "hello receipt", text: asText(helloDocument) },
  { id: "todo", name: "to-do list", text: asText(todo) },
  { id: "stub", name: "story stub", text: asText(stub) },
  { id: "table", name: "small table", text: asText(table) },
];
