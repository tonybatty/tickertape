import { CURRENT_VERSION } from "@tickertape/core";

export const helloDocument = {
  version: CURRENT_VERSION,
  parts: [
    { name: "masthead", title: "Tickertape", tagline: "Hello from the kit" },
    { name: "textLine", text: [{ text: "This receipt was made from the code on this page.", bold: false }] },
    {
      name: "tickList",
      items: [
        { text: "A document in", done: true },
        { text: "A layout for 58 mm paper", done: true },
        { text: "Dots out", done: true },
      ],
    },
    { name: "ornament", length: "full" },
    { name: "cut" },
  ],
};
