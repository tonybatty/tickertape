import type { ComponentDefinition } from "./types.js";
import { group, mark, run } from "./text.js";

/** A checklist: a box or a tick in front of each item, with wrapped text hanging under its first line. */
export const tickList: ComponentDefinition = {
  name: "tickList",
  description: "A list of items, each with a box or a tick in front of it.",
  options: [
    {
      name: "items",
      kind: "rows",
      required: true,
      min: 1,
      max: 12,
      description: "The items.",
      fields: [
        { name: "text", kind: "text", required: true, min: 1, max: 80, description: "What to do." },
        { name: "done", kind: "boolean", required: false, default: false, description: "True for a ticked item." },
      ],
    },
  ],
  skinFields: [
    { field: "todo", cells: 1, description: "The mark in front of an item that is not done." },
    { field: "done", cells: 1, description: "The mark in front of an item that is done." },
  ],
  widerPaper: {
    behaviour: "fills",
    says: "The text column gets wider, so items wrap less. It is never taller.",
  },
  build(options, skin) {
    const items = options["items"] as readonly { text: string; done?: boolean }[];
    return group({
      name: "table",
      columns: [
        { priority: 90, minWidth: 1 },
        { priority: 100, minWidth: 1 },
      ],
      rows: items.map((item) => [
        [run(mark(skin, "tickList", item.done === true ? "done" : "todo"), "body", skin)],
        [run(item.text, "body", skin)],
      ]),
    });
  },
  textOf: (options) => (options["items"] as readonly { text: string }[]).map((item) => item.text),
  sample: {
    items: [
      { text: "Buy bread", done: true },
      { text: "Post the letter" },
      { text: "Call the dentist" },
    ],
  },
};
