import { CURRENT_VERSION } from "@tickertape/core";

// A document that `expand` refuses, so the page's draw-failure path can be tested (Requirement 4.5).
export const helloDocument = {
  version: CURRENT_VERSION,
  parts: [{ name: "noSuchPart" }],
};
