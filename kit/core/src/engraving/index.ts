// Engravings: weather, sky and Haunt pictures made of printed lines only (spec receipt-type-and-engraving).
// Every function is pure: the same Box (and seed) gives the same dots. `pictureOf` turns a drawing into an image Part.
export type { Box, Hatch, HatchDirection } from "./canvas.js";
export { MIN_PITCH, hatchOf, outlineOf } from "./canvas.js";
export { inkReport, INK_SHARE_LIMIT, BAND_LIMIT_MM } from "./ink.js";
export type { InkReport } from "./ink.js";
export { pictureOf } from "./picture.js";
export { engraveFog, engraveRain, engraveCloud, engraveSun, engraveNightSky, engraveSunrise, engraveSunset } from "./weather.js";
export {
  engraveBat,
  engraveMoon,
  engraveCockcrow,
  engraveOmens,
  engraveGraveyard,
  engraveOrnament,
  engraveCoffinBox,
  OMEN_KINDS,
} from "./haunt.js";
export type { OmenKind, CoffinOptions } from "./haunt.js";
export { engraveShape, engraveLettering, fitLettering } from "./lettering.js";
export type { LetteringOptions } from "./lettering.js";
