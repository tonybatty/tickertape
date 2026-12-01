import type { Driver } from "./driver.js";
import { decodeEscpos } from "./escpos-decode.js";
import { encodeEscpos } from "./escpos-encode.js";

/** The ESC/POS raster Driver: `GS v 0` Bands, then a cut or a Tear_Line and feed. */
export const escposDriver: Driver = {
  id: "escpos-raster",
  encode: encodeEscpos,
  decode: decodeEscpos,
};
