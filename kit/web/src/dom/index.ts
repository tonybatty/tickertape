// The DOM entry of @tickertape/web: the few lines that touch a canvas, a download,
// localStorage, navigator.usb and matchMedia. They hold no decisions.
export { canvasSurface } from "./canvas-surface.js";
export type { CanvasDocument, SurfaceContainer } from "./canvas-surface.js";
export { browserDownloader, browserEnv, browserReducedMotion, browserStorage, browserUsb, showPrinter } from "./browser.js";
export { DESK_COLOUR, applyLook, lookFor } from "./frame.js";
export type { Look } from "./frame.js";
