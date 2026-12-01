// The public API of raster-encoding: draw a Page to dots, then turn dots into printer bytes.
export { render } from "./render.js";
export { createBitmap, checkBitmap, getDot, setDot, fillRect, invertRect, blit, diffBitmaps } from "./bitmap.js";
export type { Bitmap, BitmapDiff } from "./bitmap.js";
export type { RasterError, RasterErrorCode } from "./error.js";
export { bodyFont, smallFont } from "./fonts/faces.js";
export { drawText, PLAIN } from "./text.js";
export type { TextStyle } from "./text.js";
export { getDriver } from "./drivers.js";
export { escposDriver } from "./escpos.js";
export { pngDriver } from "./png.js";
export { tearLineBitmap, MID_CUT } from "./escpos-encode.js";
export { cutMarks, partialCutRows } from "./cut-marks.js";
export type { CutMark } from "./cut-marks.js";
export { roundTrip } from "./round-trip.js";
export type { RoundTripResult } from "./round-trip.js";
export type { Driver, Job, DecodedReceipt, EncodeResult, DecodeResult } from "./driver.js";
export { validateDeviceProfile, PROFILE_58MM, PROFILE_80MM } from "./profile.js";
export type { DeviceProfile, NormalizedDeviceProfile, DriverId, CutterMode } from "./profile.js";
