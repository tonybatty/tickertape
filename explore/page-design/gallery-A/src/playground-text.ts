// The words of the playground page. The tests read these strings for style, so nothing here is typed anywhere else.

export const PLAYGROUND_TEXT = {
  title: "Playground",
  lede: "Change the receipt document in the box and the receipt on the screen changes with it. It shows 58 mm paper on a screen. Nothing is sent to a printer.",
  back: "Back to Tickertape",
  boxLabel: "Receipt document (JSON)",
  examplesLabel: "Examples",
  loadPrefix: "Load",
  messageLabel: "Is the document valid?",
  noScript: "The playground needs scripts to draw the receipt. Turn scripts on and reload the page.",
  drawFailed: "The receipt could not be drawn. Reload the page to try again.",
  valid: "The document is valid. The receipt on the screen is printed from it.",
  empty:
    "The box is empty, so there is nothing to print. The receipt on the screen is the last good one.\n1. Type a receipt document, or load an example.\n2. The receipt prints as soon as the document is valid.",
  notJson: "The text is not JSON, so it cannot be read.",
  notJsonAt: "The text is not JSON. It stopped making sense near character",
  invalidHead: "The document is not valid. The receipt on the screen is the last good one.",
  steps: "1. Fix that place in the box.\n2. The receipt prints again as soon as the document is valid.",
  more: "More problems follow the first ones. Fix these and check again.",
  footerPlayground: "Try the playground",
} as const;
