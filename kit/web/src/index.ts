// The public entry of @tickertape/web. It holds no framework and no DOM.
// More exports are added as the parts are built: profiles, settings and support (task 3),
// screen text (task 4), and the rest after that.
export { initialJob, step } from "./job.js";
export type { JobEvent, JobState } from "./job.js";
export { FAILURE_REASONS, splitChunks, toEscposProfile } from "./transport.js";
export type { FailureReason, OpenResult, Result, SendResult, Transport, WebError, WebErrorCode } from "./transport.js";
export { GENERIC_58MM, MUNBYN_ITPP047, PRESS_FEED_DOTS_PER_SECOND, PRESS_FEED_LONGEST_SECONDS, PRINT_WIDTHS, withPrintWidth } from "./profile.js";
export type { PrintWidth, WebDeviceProfile, WebSettings } from "./profile.js";
export { LEGACY_KEYS, PRINTER_KEY, loadSettings, saveSettings } from "./settings.js";
export type { SavedSettings, StorageLike } from "./settings.js";
export { detectSupport } from "./support.js";
export { ERROR_TEXT, PRESS_TEXT, SCREEN_TEXT, STUB_TEXT, fillText, mergeText } from "./text.js";
export type { ErrorText, ErrorTextMap, PressText, ScreenText, StubText } from "./text.js";
export { bitmapToRgba, paperFromBytes } from "./paper.js";
export { PAPER_PX_PER_MM, TILE_ROWS, paperCssWidth, paperGeometry, tileBitmap, tileCount } from "./geometry.js";
export type { PaperGeometry } from "./geometry.js";
export { rulerReading } from "./ruler.js";
export { readerLines } from "./reader-text.js";
export { saveBytes, saveFileName, savePng } from "./save.js";
export type { Downloader, SaveResult } from "./save.js";
export type { Clock, Surface } from "./surface.js";
export { BLACK_SLOWDOWN, CUT_MS, MIN_STEP_MS, STEP_ROWS, planFeed, stepShares, stepWait } from "./feed-step.js";
export { createScreenPrinter } from "./screen-printer.js";
export type { ScreenPrinter } from "./screen-printer.js";
export { removeRows, stubAtRow, tapRow } from "./stubs.js";
export { runJob } from "./run-job.js";
export type { RunJobInput } from "./run-job.js";
export type {
  UsbAlternateLike,
  UsbConfigurationLike,
  UsbDeviceLike,
  UsbEndpointLike,
  UsbFilter,
  UsbInterfaceLike,
  UsbLike,
} from "./usb-like.js";
export { USB_VENDORS } from "./usb-vendors.js";
export type { UsbVendor } from "./usb-vendors.js";
export { findDevice, findEndpoint } from "./usb-find.js";
export type { FindResult } from "./usb-find.js";
export { createUsbTransport } from "./usb-transport.js";
export { CONTROL_ORDER, connectView, controlsVisible, errorView, rulerView, statusView } from "./views.js";
export type { ControlName, StatusKind } from "./views.js";
export { createPrintNow, shelfFromSearch, wantsPrintNow, withoutPrintNow } from "./print-now.js";
export type { PrintNowStart } from "./print-now.js";
export { KNOWN_PRINTERS, choiceFor, loadChoice, lookupPrinter, printerKey, saveChoice } from "./known-printers.js";
export type { KnownPrinter, PaperChoice } from "./known-printers.js";
